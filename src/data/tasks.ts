import { query } from '@/lib/db';
import { logActivity } from './activity';
import { notifyAssigned, notifyParticipants } from './notifications';
import { setTaskLabels } from './labels';
import type { Priority, Status, Task } from '@/lib/types';

const COLS = `t.Id AS id, t.ProjectId AS projectId, t.Title AS title, t.Description AS description,
       t.Priority AS priority, t.Status AS status,
       CONVERT(varchar(10), t.StartDate, 23) AS startDate,
       CONVERT(varchar(10), t.DueDate, 23) AS dueDate,
       (SELECT STRING_AGG(u.FullName, N', ') FROM TaskAssignees ta JOIN Users u ON u.Id=ta.UserId
         WHERE ta.TaskId=t.Id) AS assigneeNames,
       (SELECT STRING_AGG(CAST(ta.UserId AS VARCHAR(10)), ',') FROM TaskAssignees ta
         WHERE ta.TaskId=t.Id) AS assigneeIds,
       (SELECT COUNT(*) FROM Subtasks s WHERE s.TaskId=t.Id) AS subtaskTotal,
       (SELECT COUNT(*) FROM Subtasks s WHERE s.TaskId=t.Id AND s.IsDone=1) AS subtaskDone,
       (SELECT COUNT(*) FROM TaskDependencies d JOIN Tasks b ON b.Id=d.DependsOnId
         WHERE d.TaskId=t.Id AND b.Status<>N'Done') AS blockedCount,
       (SELECT l.Id AS id, l.Name AS name, l.Color AS color FROM TaskLabels tl JOIN Labels l ON l.Id=tl.LabelId
         WHERE tl.TaskId=t.Id ORDER BY l.Name FOR JSON PATH) AS labelsJson`;
const SELECT = `SELECT ${COLS} FROM Tasks t`;

type Row = Omit<Task, 'labels'> & { labelsJson: string | null };
const toTask = ({ labelsJson, ...rest }: Row): Task => ({ ...rest, labels: labelsJson ? JSON.parse(labelsJson) : [] });

export interface TaskFilter { assignee?: number; priority?: Priority; label?: number; q?: string }

/**
 * Tìm kiếm theo từ khoá: mỗi từ (tối đa 5 từ) phải xuất hiện ở ÍT NHẤT MỘT trong các nơi:
 * tiêu đề, mô tả, tên nhãn, tiêu đề việc con, nội dung bình luận. Các từ kết hợp bằng AND.
 * Collation Vietnamese_CI_AI: không phân biệt hoa/thường và dấu (gõ "thiet ke" vẫn khớp "Thiết kế").
 */
function searchClause(q: string | undefined, params: Record<string, unknown>): string {
  const words = (q ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 5);
  let sql = '';
  words.forEach((w, i) => {
    params[`w${i}`] = '%' + w.slice(0, 50).replace(/[\\%_\[]/g, (c) => '\\' + c) + '%';
    const L = `COLLATE Vietnamese_CI_AI LIKE @w${i} ESCAPE '\\'`;
    sql += ` AND (t.Title ${L} OR t.Description ${L}
      OR EXISTS (SELECT 1 FROM Comments c WHERE c.TaskId=t.Id AND c.Content ${L})
      OR EXISTS (SELECT 1 FROM Subtasks s WHERE s.TaskId=t.Id AND s.Title ${L})
      OR EXISTS (SELECT 1 FROM TaskLabels tl JOIN Labels lb ON lb.Id=tl.LabelId WHERE tl.TaskId=t.Id AND lb.Name ${L}))`;
  });
  return sql;
}

export async function listTasks(projectId: number, f: TaskFilter = {}): Promise<Task[]> {
  let where = 'WHERE t.ProjectId=@projectId';
  const params: Record<string, unknown> = { projectId };
  if (f.assignee) {
    where += ' AND EXISTS (SELECT 1 FROM TaskAssignees x WHERE x.TaskId=t.Id AND x.UserId=@assignee)';
    params.assignee = f.assignee;
  }
  if (f.priority) { where += ' AND t.Priority=@priority'; params.priority = f.priority; }
  if (f.label) {
    where += ' AND EXISTS (SELECT 1 FROM TaskLabels y WHERE y.TaskId=t.Id AND y.LabelId=@label)';
    params.label = f.label;
  }
  where += searchClause(f.q, params);
  return (await query<Row>(`${SELECT} ${where} ORDER BY t.Position, t.Id`, params)).map(toTask);
}

/** Tìm kiếm xuyên mọi dự án mà người dùng tham gia (trang /search). */
export async function searchTasks(userId: number, q: string) {
  const params: Record<string, unknown> = { userId };
  const where = searchClause(q, params);
  const rows = await query<Row & { projectName: string }>(
    `SELECT TOP 50 ${COLS}, p.Name AS projectName
     FROM Tasks t
     JOIN Projects p ON p.Id=t.ProjectId
     JOIN ProjectMembers pm ON pm.ProjectId=p.Id AND pm.UserId=@userId
     WHERE 1=1 ${where}
     ORDER BY t.UpdatedAt DESC`, params);
  return rows.map((r) => ({ ...toTask(r), projectName: r.projectName }));
}

export async function getTask(id: number): Promise<Task | null> {
  const r = await query<Row>(`${SELECT} WHERE t.Id=@id`, { id });
  return r[0] ? toTask(r[0]) : null;
}

export interface TaskInput {
  title: string; description: string | null; priority: Priority;
  startDate: string | null; dueDate: string | null; assigneeIds: number[]; labelIds: number[];
}

async function setAssignees(taskId: number, projectId: number, ids: number[]) {
  // Chỉ nhận những người thực sự là thành viên của dự án
  await query(
    `DELETE FROM TaskAssignees WHERE TaskId=@taskId;
     INSERT INTO TaskAssignees(TaskId, UserId)
       SELECT @taskId, pm.UserId FROM ProjectMembers pm
       WHERE pm.ProjectId=@projectId AND pm.UserId IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@ids, ','))`,
    { taskId, projectId, ids: ids.join(',') });
}

export async function createTask(projectId: number, input: TaskInput, userId: number): Promise<number> {
  const r = await query<{ id: number }>(
    `INSERT INTO Tasks(ProjectId, Title, Description, Priority, StartDate, DueDate, CreatedBy, Position)
     OUTPUT INSERTED.Id AS id
     VALUES(@projectId, @title, @description, @priority, @startDate, @dueDate, @userId,
            ISNULL((SELECT MAX(Position) FROM Tasks WHERE ProjectId=@projectId AND Status=N'To Do'), 0) + 1)`,
    { projectId, title: input.title, description: input.description, priority: input.priority,
      startDate: input.startDate, dueDate: input.dueDate, userId });
  const id = r[0].id;
  await setAssignees(id, projectId, input.assigneeIds);
  await setTaskLabels(id, projectId, input.labelIds);
  await logActivity(id, userId, 'create', 'đã tạo công việc');
  await notifyAssigned(id, input.assigneeIds, userId, input.title);
  return id;
}

/**
 * Di chuyển task (kéo thả Kanban).
 * - orderedIds = thứ tự mới của TOÀN BỘ cột đích (đã gồm task được kéo) -> ghi lại Position 0..n-1
 * - orderedIds = null -> đưa task xuống cuối cột đích
 * Toàn bộ chạy trong một transaction; CompletedAt được đặt khi sang Done và xoá khi rời Done.
 */
export async function moveTask(task: Task, status: Status, orderedIds: number[] | null, userId: number) {
  const params: Record<string, unknown> = { pid: task.projectId, tid: task.id, status };
  let sql = 'SET XACT_ABORT ON; BEGIN TRAN;';
  if (orderedIds) {
    orderedIds.forEach((id, i) => {
      params[`i${i}`] = id; params[`p${i}`] = i;
      sql += ` UPDATE Tasks SET Position=@p${i} WHERE Id=@i${i} AND ProjectId=@pid;`;
    });
  } else {
    sql += ` UPDATE Tasks SET Position = ISNULL((SELECT MAX(Position) FROM Tasks
               WHERE ProjectId=@pid AND Status=@status), 0) + 1 WHERE Id=@tid;`;
  }
  sql += ` UPDATE Tasks SET Status=@status, UpdatedAt=SYSDATETIME(),
             CompletedAt = CASE WHEN @status=N'Done' THEN ISNULL(CompletedAt, SYSDATETIME()) ELSE NULL END
           WHERE Id=@tid AND Status<>@status; COMMIT;`;
  await query(sql, params);

  if (task.status !== status) {
    await logActivity(task.id, userId, 'status', `đã chuyển trạng thái từ "${task.status}" sang "${status}"`);
    await notifyParticipants(task.id, userId, `Công việc "${task.title}" được chuyển sang ${status}`);
  }
}

/** Đổi trạng thái bằng danh sách chọn (không kéo thả): đưa xuống cuối cột đích. */
export async function updateStatus(task: Task, status: Status, userId: number) {
  if (task.status === status) return;
  await moveTask(task, status, null, userId);
}

/** Manager sửa các trường của task; mỗi thay đổi đáng chú ý đều được ghi log. */
export async function updateTask(task: Task, input: TaskInput, userId: number) {
  await query(
    `UPDATE Tasks SET Title=@title, Description=@description, Priority=@priority,
       StartDate=@startDate, DueDate=@dueDate, UpdatedAt=SYSDATETIME() WHERE Id=@id`,
    { id: task.id, title: input.title, description: input.description, priority: input.priority,
      startDate: input.startDate, dueDate: input.dueDate });

  const oldList = (task.assigneeIds ?? '').split(',').filter(Boolean).map(Number);
  const oldIds = [...oldList].sort().join(',');
  const newIds = [...input.assigneeIds].map(String).sort().join(',');
  await setAssignees(task.id, task.projectId, input.assigneeIds);

  if (task.dueDate !== input.dueDate)
    await logActivity(task.id, userId, 'deadline', `đã đổi deadline từ ${task.dueDate ?? '(trống)'} sang ${input.dueDate ?? '(trống)'}`);
  if (task.priority !== input.priority)
    await logActivity(task.id, userId, 'priority', `đã đổi mức ưu tiên từ ${task.priority} sang ${input.priority}`);
  if (oldIds !== newIds) {
    await logActivity(task.id, userId, 'assign', 'đã thay đổi người thực hiện');
    await notifyAssigned(task.id, input.assigneeIds.filter((id) => !oldList.includes(id)), userId, input.title);
  }
  const oldLabels = task.labels.map((l) => l.id).sort().join(',');
  if (oldLabels !== [...input.labelIds].sort().join(',')) {
    await setTaskLabels(task.id, task.projectId, input.labelIds);
    await logActivity(task.id, userId, 'label', 'đã thay đổi nhãn');
  }
  if (task.title !== input.title) await logActivity(task.id, userId, 'title', `đã đổi tiêu đề thành "${input.title}"`);
}

export async function deleteTask(id: number) {
  // TaskDependencies.DependsOnId không cascade nên xoá các dòng trỏ tới task này trước
  await query(`DELETE FROM TaskDependencies WHERE DependsOnId=@id; DELETE FROM Tasks WHERE Id=@id`, { id });
}

/** Mọi task giao cho tôi ở tất cả dự án (trừ dự án đã lưu trữ), sắp theo hạn chót. */
export async function listMyTasks(userId: number, includeDone: boolean) {
  const rows = await query<Row & { projectName: string; projectId: number }>(
    `SELECT ${COLS}, p.Name AS projectName
     FROM Tasks t
     JOIN TaskAssignees ta ON ta.TaskId=t.Id AND ta.UserId=@userId
     JOIN Projects p ON p.Id=t.ProjectId
     WHERE p.IsArchived=0 AND (@includeDone=1 OR t.Status<>N'Done')
     ORDER BY CASE WHEN t.DueDate IS NULL THEN 1 ELSE 0 END, t.DueDate, t.Id`, { userId, includeDone });
  return rows.map((r) => ({ ...toTask(r), projectName: r.projectName }));
}

/** Nhân bản task: sao chép thông tin, người thực hiện, nhãn và việc con (đặt lại chưa xong). Không sao chép bình luận, tệp, giờ làm, phụ thuộc. */
export async function cloneTask(task: Task, userId: number): Promise<number> {
  const id = await createTask(task.projectId, {
    title: ('Bản sao – ' + task.title).slice(0, 200), description: task.description, priority: task.priority,
    startDate: task.startDate, dueDate: task.dueDate,
    assigneeIds: (task.assigneeIds ?? '').split(',').filter(Boolean).map(Number), labelIds: task.labels.map((l) => l.id),
  }, userId);
  await query(`INSERT INTO Subtasks(TaskId, Title, IsDone, Position) SELECT @id, Title, 0, Position FROM Subtasks WHERE TaskId=@old`, { id, old: task.id });
  await logActivity(id, userId, 'clone', `đã nhân bản từ công việc "${task.title}"`);
  return id;
}
