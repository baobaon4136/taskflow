import { query } from '@/lib/db';
import { logActivity } from './activity';
import type { Priority, Status, Task } from '@/lib/types';

const SELECT = `
SELECT t.Id AS id, t.ProjectId AS projectId, t.Title AS title, t.Description AS description,
       t.Priority AS priority, t.Status AS status,
       CONVERT(varchar(10), t.StartDate, 23) AS startDate,
       CONVERT(varchar(10), t.DueDate, 23) AS dueDate,
       (SELECT STRING_AGG(u.FullName, N', ') FROM TaskAssignees ta JOIN Users u ON u.Id=ta.UserId
         WHERE ta.TaskId=t.Id) AS assigneeNames,
       (SELECT STRING_AGG(CAST(ta.UserId AS VARCHAR(10)), ',') FROM TaskAssignees ta
         WHERE ta.TaskId=t.Id) AS assigneeIds
FROM Tasks t`;

export interface TaskFilter { assignee?: number; priority?: Priority }

export async function listTasks(projectId: number, f: TaskFilter = {}): Promise<Task[]> {
  let where = 'WHERE t.ProjectId=@projectId';
  const params: Record<string, unknown> = { projectId };
  if (f.assignee) {
    where += ' AND EXISTS (SELECT 1 FROM TaskAssignees x WHERE x.TaskId=t.Id AND x.UserId=@assignee)';
    params.assignee = f.assignee;
  }
  if (f.priority) { where += ' AND t.Priority=@priority'; params.priority = f.priority; }
  return query<Task>(`${SELECT} ${where}
    ORDER BY CASE t.Priority WHEN N'High' THEN 0 WHEN N'Medium' THEN 1 ELSE 2 END, t.DueDate`, params);
}

export async function getTask(id: number): Promise<Task | null> {
  const r = await query<Task>(`${SELECT} WHERE t.Id=@id`, { id });
  return r[0] ?? null;
}

export interface TaskInput {
  title: string; description: string | null; priority: Priority;
  startDate: string | null; dueDate: string | null; assigneeIds: number[];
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
    `INSERT INTO Tasks(ProjectId, Title, Description, Priority, StartDate, DueDate, CreatedBy)
     OUTPUT INSERTED.Id AS id
     VALUES(@projectId, @title, @description, @priority, @startDate, @dueDate, @userId)`,
    { projectId, title: input.title, description: input.description, priority: input.priority,
      startDate: input.startDate, dueDate: input.dueDate, userId });
  const id = r[0].id;
  await setAssignees(id, projectId, input.assigneeIds);
  await logActivity(id, userId, 'create', 'đã tạo công việc');
  return id;
}

/** Cập nhật trạng thái (kéo thả Kanban) và ghi Activity Log. */
export async function updateStatus(task: Task, status: Status, userId: number) {
  if (task.status === status) return;
  await query(`UPDATE Tasks SET Status=@status, UpdatedAt=SYSDATETIME() WHERE Id=@id`, { id: task.id, status });
  await logActivity(task.id, userId, 'status', `đã chuyển trạng thái từ "${task.status}" sang "${status}"`);
}

/** Manager sửa các trường của task; mỗi thay đổi đáng chú ý đều được ghi log. */
export async function updateTask(task: Task, input: TaskInput, userId: number) {
  await query(
    `UPDATE Tasks SET Title=@title, Description=@description, Priority=@priority,
       StartDate=@startDate, DueDate=@dueDate, UpdatedAt=SYSDATETIME() WHERE Id=@id`,
    { id: task.id, title: input.title, description: input.description, priority: input.priority,
      startDate: input.startDate, dueDate: input.dueDate });

  const oldIds = (task.assigneeIds ?? '').split(',').filter(Boolean).sort().join(',');
  const newIds = [...input.assigneeIds].map(String).sort().join(',');
  await setAssignees(task.id, task.projectId, input.assigneeIds);

  if (task.dueDate !== input.dueDate)
    await logActivity(task.id, userId, 'deadline', `đã đổi deadline từ ${task.dueDate ?? '(trống)'} sang ${input.dueDate ?? '(trống)'}`);
  if (task.priority !== input.priority)
    await logActivity(task.id, userId, 'priority', `đã đổi mức ưu tiên từ ${task.priority} sang ${input.priority}`);
  if (oldIds !== newIds) await logActivity(task.id, userId, 'assign', 'đã thay đổi người thực hiện');
  if (task.title !== input.title) await logActivity(task.id, userId, 'title', `đã đổi tiêu đề thành "${input.title}"`);
}

export async function deleteTask(id: number) {
  await query(`DELETE FROM Tasks WHERE Id=@id`, { id });
}
