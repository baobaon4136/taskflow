import { query } from '@/lib/db';
import type { ProjectRole } from '@/lib/types';

export interface ProjectSummary {
  id: number; name: string; description: string | null; workspaceName: string;
  role: ProjectRole; totalTasks: number; doneTasks: number; overdueTasks: number;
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

export async function createProject(workspaceId: number, name: string, description: string | null, userId: number) {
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
  return r[0]?.id ?? null;
}

export async function listProjectsForUser(userId: number) {
  return query<ProjectSummary>(
    `SELECT p.Id AS id, p.Name AS name, p.Description AS description, w.Name AS workspaceName, pm.Role AS role,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id) AS totalTasks,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id AND t.Status=N'Done') AS doneTasks,
       (SELECT COUNT(*) FROM Tasks t WHERE t.ProjectId=p.Id AND t.Status<>N'Done'
                                         AND t.DueDate < CAST(GETDATE() AS DATE)) AS overdueTasks
     FROM ProjectMembers pm
     JOIN Projects p ON p.Id = pm.ProjectId
     JOIN Workspaces w ON w.Id = p.WorkspaceId
     WHERE pm.UserId=@userId ORDER BY w.Name, p.Name`, { userId });
}

export async function getProject(id: number) {
  const r = await query<{ id: number; name: string; description: string | null; workspaceName: string }>(
    `SELECT p.Id AS id, p.Name AS name, p.Description AS description, w.Name AS workspaceName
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
