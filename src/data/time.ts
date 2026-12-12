import { query } from '@/lib/db';

export interface TimeSummary {
  totalSeconds: number;
  perUser: { name: string; seconds: number }[];
  myRunning: { elapsed: number } | null;            // đồng hồ của tôi đang chạy trên CHÍNH task này
  runningElsewhere: { taskId: number; title: string } | null; // đang chạy ở task khác
}

/** Bắt đầu bấm giờ. Mỗi người chỉ có 1 đồng hồ chạy: bắt đầu task mới sẽ tự dừng đồng hồ cũ (trong 1 transaction). */
export async function startTimer(taskId: number, userId: number) {
  await query(
    `SET XACT_ABORT ON; BEGIN TRAN;
       UPDATE TimeEntries SET EndedAt=SYSDATETIME() WHERE UserId=@userId AND EndedAt IS NULL;
       INSERT INTO TimeEntries(TaskId, UserId) VALUES(@taskId, @userId);
     COMMIT;`, { taskId, userId });
}

export async function stopTimer(taskId: number, userId: number): Promise<number> {
  const r = await query<{ seconds: number }>(
    `UPDATE TimeEntries SET EndedAt=SYSDATETIME()
     OUTPUT DATEDIFF(SECOND, INSERTED.StartedAt, INSERTED.EndedAt) AS seconds
     WHERE TaskId=@taskId AND UserId=@userId AND EndedAt IS NULL`, { taskId, userId });
  return r.reduce((s, x) => s + x.seconds, 0);
}

export async function addManualTime(taskId: number, userId: number, minutes: number) {
  await query(
    `INSERT INTO TimeEntries(TaskId, UserId, StartedAt, EndedAt)
     VALUES(@taskId, @userId, DATEADD(MINUTE, -@minutes, SYSDATETIME()), SYSDATETIME())`, { taskId, userId, minutes });
}

export async function timeSummary(taskId: number, userId: number): Promise<TimeSummary> {
  const [per, run] = await Promise.all([
    query<{ name: string; seconds: number }>(
      `SELECT u.FullName AS name, SUM(DATEDIFF(SECOND, te.StartedAt, ISNULL(te.EndedAt, SYSDATETIME()))) AS seconds
       FROM TimeEntries te JOIN Users u ON u.Id=te.UserId
       WHERE te.TaskId=@taskId GROUP BY u.Id, u.FullName ORDER BY seconds DESC`, { taskId }),
    query<{ taskId: number; title: string; elapsed: number }>(
      `SELECT TOP 1 te.TaskId AS taskId, t.Title AS title, DATEDIFF(SECOND, te.StartedAt, SYSDATETIME()) AS elapsed
       FROM TimeEntries te JOIN Tasks t ON t.Id=te.TaskId WHERE te.UserId=@userId AND te.EndedAt IS NULL`, { userId }),
  ]);
  const r = run[0];
  return {
    totalSeconds: per.reduce((s, p) => s + p.seconds, 0),
    perUser: per,
    myRunning: r && r.taskId === taskId ? { elapsed: r.elapsed } : null,
    runningElsewhere: r && r.taskId !== taskId ? { taskId: r.taskId, title: r.title } : null,
  };
}

/** Giờ công theo thành viên của một dự án (cho trang thống kê). */
export async function projectTimeByUser(projectId: number) {
  return query<{ name: string; hours: number }>(
    `SELECT u.FullName AS name,
            ROUND(SUM(DATEDIFF(SECOND, te.StartedAt, ISNULL(te.EndedAt, SYSDATETIME()))) / 3600.0, 1) AS hours
     FROM TimeEntries te JOIN Tasks t ON t.Id=te.TaskId JOIN Users u ON u.Id=te.UserId
     WHERE t.ProjectId=@projectId GROUP BY u.Id, u.FullName ORDER BY hours DESC`, { projectId });
}

/** Tổng giờ đã ghi theo từng task của dự án (cho file Excel). */
export async function taskHours(projectId: number) {
  const r = await query<{ taskId: number; hours: number }>(
    `SELECT te.TaskId AS taskId, ROUND(SUM(DATEDIFF(SECOND, te.StartedAt, ISNULL(te.EndedAt, SYSDATETIME()))) / 3600.0, 2) AS hours
     FROM TimeEntries te JOIN Tasks t ON t.Id=te.TaskId WHERE t.ProjectId=@projectId GROUP BY te.TaskId`, { projectId });
  return new Map(r.map((x) => [x.taskId, x.hours]));
}
