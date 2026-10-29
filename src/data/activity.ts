import { query } from '@/lib/db';

export async function logActivity(taskId: number, userId: number, action: string, detail: string) {
  await query(`INSERT INTO ActivityLogs(TaskId, UserId, Action, Detail) VALUES(@taskId, @userId, @action, @detail)`,
    { taskId, userId, action, detail });
}

export async function listActivity(taskId: number) {
  return query<{ id: number; fullName: string; action: string; detail: string; createdAt: string }>(
    `SELECT a.Id AS id, u.FullName AS fullName, a.Action AS action, a.Detail AS detail,
            CONVERT(varchar(16), a.CreatedAt, 120) AS createdAt
     FROM ActivityLogs a JOIN Users u ON u.Id=a.UserId
     WHERE a.TaskId=@taskId ORDER BY a.CreatedAt DESC, a.Id DESC`, { taskId });
}
