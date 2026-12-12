import { query } from '@/lib/db';
import type { ProjectRole } from '@/lib/types';
import { templateByKey } from '@/lib/templates';

export interface ProjectSummary {
  id: number; name: string; description: string | null; workspaceName: string;
  role: ProjectRole; isPinned: boolean; totalTasks: number; doneTasks: number; overdueTasks: number; memberNames: string | null;
}

export async function listWorkspacesOwned(userId: number) {
  return query<{ id: number; name: string }>(
    `SELECT Id AS id, Name AS name FROM Workspaces WHERE OwnerId=@userId ORDER BY Name`, { userId });
}

export async function createWorkspace(name: string, ownerId: number): Promise<number> {
  const r = await query<{ id: number }>(
    `INSERT INTO Workspaces(Name, OwnerId) OUTPUT INSERTED.Id AS id VALUES(@name, @ownerId)`,
    { name, ownerId });
  return r[0].id;
}

export async function createProject(workspaceId: number, name: string, description: string | null, userId: number, templateKey?: string) {
  // Người tạo dự án tự động là Manager; 2 lệnh INSERT nằm trong 1 transaction
  const r = await query<{ id: number | null }>(
    `SET XACT_ABORT ON;
     BEGIN TRAN;
       DECLARE @pid INT;
       INSERT INTO Projects(WorkspaceId, Name, Description, CreatedBy)
         SELECT Id, @name, @description, @userId FROM Workspaces WHERE Id=@workspaceId AND OwnerId=@userId;
       SET @pid = SCOPE_IDENTITY();
       IF @@ROWCOUNT > 0
         INSERT INTO ProjectMembers(ProjectId, UserId, Role) VALUES(@pid, @userId, N'Manager');
     COMMIT;
     SELECT @pid AS id;`,
    { workspaceId, name, description, userId });
  const id = r[0]?.id ?? null;
  if (id && templateKey) await applyTemplate(id, userId, templateKey);
  return id;
}

/** Sao chép nhãn + công việc của mẫu vào dự án mới (ngày tính tương đối từ hôm nay). */
async function applyTemplate(projectId: number, userId: number, key: string) {
  const tpl = templateByKey(key);
  if (!tpl) return;
  const labelIds: Record<string, number> = {};
  for (const [name, color] of tpl.labels) {
    const r = await query<{ id: number }>(
      `INSERT INTO Labels(ProjectId, Name, Color) OUTPUT INSERTED.Id AS id VALUES(@projectId, @name, @color)`, { projectId, name, color });
    labelIds[name] = r[0].id;
  }
  let pos = 0;
  for (const t of tpl.tasks) {
    pos += 1;
    const r = await query<{ id: number }>(
      `INSERT INTO Tasks(ProjectId, Title, Priority, StartDate, DueDate, CreatedBy, Position)
       OUTPUT INSERTED.Id AS id
       VALUES(@projectId, @title, @priority, DATEADD(DAY, @s, CAST(GETDATE() AS DATE)), DATEADD(DAY, @d, CAST(GETDATE() AS DATE)), @userId, @pos)`,
      { projectId, title: t.title, priority: t.priority, s: t.start, d: t.due, userId, pos });
    for (const ln of t.labels)
      if (labelIds[ln]) await query(`INSERT INTO TaskLabels(TaskId, LabelId) VALUES(@t, @l)`, { t: r[0].id, l: labelIds[ln] });
  }
}

export async function listProjectsForUser(userId: number, archived = false) {
  return query<ProjectSummary>(
    `SELECT p.Id AS id, p.Name AS name, p.Description AS description, w.Name AS workspaceName, pm.Role AS role, pm.IsPinned AS isPinned,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id) AS totalTasks,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id AND t.Status=N'Done') AS doneTasks,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id AND t.Status<>N'Done'
                                         AND t.DueDate < CAST(GETDATE() AS DATE)) AS overdueTasks,
       (SELECT STRING_AGG(u.FullName, N', ') FROM ProjectMembers m2 JOIN Users u ON u.Id=m2.UserId
         WHERE m2.ProjectId=p.Id) AS memberNames
     FROM ProjectMembers pm
     JOIN Projects p ON p.Id = pm.ProjectId
     JOIN Workspaces w ON w.Id = p.WorkspaceId
     WHERE pm.UserId=@userId AND p.IsArchived=@archived ORDER BY pm.IsPinned DESC, w.Name, p.Name`, { userId, archived });
}

export async function getProject(id: number) {
  const r = await query<{ id: number; name: string; description: string | null; workspaceName: string; isArchived: boolean }>(
    `SELECT p.Id AS id, p.Name AS name, p.Description AS description, w.Name AS workspaceName, p.IsArchived AS isArchived
     FROM Projects p JOIN Workspaces w ON w.Id=p.WorkspaceId WHERE p.Id=@id`, { id });
  return r[0] ?? null;
}

export async function getMemberRole(projectId: number, userId: number): Promise<ProjectRole | null> {
  const r = await query<{ role: ProjectRole }>(
    `SELECT Role AS role FROM ProjectMembers WHERE ProjectId=@projectId AND UserId=@userId`,
    { projectId, userId });
  return r[0]?.role ?? null;
}

export async function listMembers(projectId: number) {
  return query<{ userId: number; fullName: string; email: string; role: ProjectRole }>(
    `SELECT u.Id AS userId, u.FullName AS fullName, u.Email AS email, pm.Role AS role
     FROM ProjectMembers pm JOIN Users u ON u.Id=pm.UserId
     WHERE pm.ProjectId=@projectId ORDER BY pm.Role, u.FullName`, { projectId });
}

export async function addMemberByEmail(projectId: number, email: string): Promise<'ok' | 'not_found' | 'exists'> {
  const u = await query<{ id: number }>(`SELECT Id AS id FROM Users WHERE Email=@email AND IsActive=1`, { email });
  if (!u[0]) return 'not_found';
  const ex = await getMemberRole(projectId, u[0].id);
  if (ex) return 'exists';
  await query(`INSERT INTO ProjectMembers(ProjectId, UserId, Role) VALUES(@projectId, @userId, N'Member')`,
    { projectId, userId: u[0].id });
  return 'ok';
}

export async function removeMember(projectId: number, userId: number) {
  await query(
    `SET XACT_ABORT ON;
     BEGIN TRAN;
       DELETE ta FROM TaskAssignees ta JOIN Tasks t ON t.Id=ta.TaskId
         WHERE t.ProjectId=@projectId AND ta.UserId=@userId;
       DELETE FROM ProjectMembers WHERE ProjectId=@projectId AND UserId=@userId AND Role=N'Member';
     COMMIT;`, { projectId, userId });
}

/**
 * Xoá dự án. Các bảng con (ProjectMembers, Tasks -> TaskAssignees, Comments, Attachments,
 * ActivityLogs, Notifications) bị xoá theo nhờ ON DELETE CASCADE.
 * Trả về tên các tệp đính kèm trên đĩa để route handler xoá nốt.
 */
export async function deleteProject(id: number): Promise<string[]> {
  const files = await query<{ storedName: string }>(
    `SELECT a.StoredName AS storedName FROM Attachments a JOIN Tasks t ON t.Id=a.TaskId WHERE t.ProjectId=@id`, { id });
  await query(
    `SET XACT_ABORT ON; BEGIN TRAN;
       DELETE tl FROM TaskLabels tl JOIN Tasks t ON t.Id=tl.TaskId WHERE t.ProjectId=@id;
       DELETE td FROM TaskDependencies td JOIN Tasks t ON t.Id=td.TaskId WHERE t.ProjectId=@id;
       DELETE FROM Projects WHERE Id=@id;
     COMMIT;`, { id });
  return files.map((f) => f.storedName);
}

export async function isProjectArchived(id: number): Promise<boolean> {
  const r = await query<{ a: boolean }>(`SELECT IsArchived AS a FROM Projects WHERE Id=@id`, { id });
  return r[0]?.a === true;
}

export async function setArchived(id: number, archived: boolean) {
  await query(`UPDATE Projects SET IsArchived=@archived WHERE Id=@id`, { id, archived });
}

/** Ghim / bỏ ghim dự án: cài đặt riêng của từng người (cột IsPinned của ProjectMembers). */
export async function setPinned(projectId: number, userId: number, pinned: boolean) {
  await query(`UPDATE ProjectMembers SET IsPinned=@pinned WHERE ProjectId=@projectId AND UserId=@userId`, { projectId, userId, pinned });
}

export async function isProjectPinned(projectId: number, userId: number): Promise<boolean> {
  const r = await query<{ p: boolean }>(`SELECT IsPinned AS p FROM ProjectMembers WHERE ProjectId=@projectId AND UserId=@userId`, { projectId, userId });
  return r[0]?.p === true;
}
