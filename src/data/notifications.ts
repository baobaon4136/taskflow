import { query } from '@/lib/db';

export interface NotificationRow { id: number; taskId: number | null; message: string; isRead: boolean; createdAt: string }
export interface DueSoonRow { taskId: number; title: string; dueDate: string; overdue: boolean }

/** Thông báo "được giao việc" cho những người MỚI được gán (không báo cho người thao tác). */
export async function notifyAssigned(taskId: number, userIds: number[], actorId: number, title: string) {
  if (!userIds.length) return;
  await query(
    `INSERT INTO Notifications(UserId, TaskId, Message)
     SELECT ta.UserId, @taskId, @message FROM TaskAssignees ta
     WHERE ta.TaskId=@taskId AND ta.UserId<>@actorId
       AND ta.UserId IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@ids, ','))`,
    { taskId, actorId, message: `Bạn được giao công việc "${title}"`.slice(0, 300), ids: userIds.join(',') });
}

/** Báo cho người thực hiện + người tạo task (trừ người thao tác). */
export async function notifyParticipants(taskId: number, actorId: number, message: string, excludeIds: number[] = []) {
  await query(
    `INSERT INTO Notifications(UserId, TaskId, Message)
     SELECT r.UserId, @taskId, @message FROM (
        SELECT UserId FROM TaskAssignees WHERE TaskId=@taskId
        UNION SELECT CreatedBy FROM Tasks WHERE Id=@taskId) r
     WHERE r.UserId<>@actorId AND r.UserId NOT IN (SELECT CAST(value AS INT) FROM STRING_SPLIT(@ex, ','))`,
    { taskId, actorId, message: message.slice(0, 300), ex: excludeIds.join(',') });
}

export async function listNotifications(userId: number) {
  return query<NotificationRow>(
    `SELECT TOP 15 Id AS id, TaskId AS taskId, Message AS message, IsRead AS isRead,
            CONVERT(varchar(16), CreatedAt, 120) AS createdAt
     FROM Notifications WHERE UserId=@userId ORDER BY CreatedAt DESC, Id DESC`, { userId });
}

export async function unreadCount(userId: number): Promise<number> {
  const r = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM Notifications WHERE UserId=@userId AND IsRead=0`, { userId });
  return r[0].n;
}

export async function markAllRead(userId: number) {
  await query(`UPDATE Notifications SET IsRead=1 WHERE UserId=@userId AND IsRead=0`, { userId });
}

/** Task của tôi chưa xong, hạn trong vòng 2 ngày tới hoặc đã quá hạn (tính trực tiếp, không lưu bảng). */
export async function listDueSoon(userId: number) {
  return query<DueSoonRow>(
    `SELECT TOP 10 t.Id AS taskId, t.Title AS title, CONVERT(varchar(10), t.DueDate, 23) AS dueDate,
            CAST(CASE WHEN t.DueDate < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END AS BIT) AS overdue
     FROM Tasks t JOIN TaskAssignees ta ON ta.TaskId=t.Id AND ta.UserId=@userId
     WHERE t.Status<>N'Done' AND t.DueDate IS NOT NULL
       AND t.DueDate <= DATEADD(DAY, 2, CAST(GETDATE() AS DATE))
     ORDER BY t.DueDate`, { userId });
}

/** Thông báo cho những người được @nhắc tên trong bình luận (không báo cho chính người viết). */
export async function notifyMentioned(taskId: number, userIds: number[], actorId: number, message: string) {
  if (!userIds.length) return;
  await query(
    `INSERT INTO Notifications(UserId, TaskId, Message)
     SELECT CAST(value AS INT), @taskId, @message FROM STRING_SPLIT(@ids, ',') WHERE CAST(value AS INT) <> @actorId`,
    { taskId, actorId, message: message.slice(0, 300), ids: userIds.join(',') });
}
