import { query } from '@/lib/db';
import { todayStr } from '@/lib/utils';

export interface Summary { total: number; done: number; overdue: number; onTimeRate: number | null; avgDays: number | null }
export interface Workload { name: string; open: number; done: number; overdue: number; doneRank: number }

export async function projectSummary(projectId: number): Promise<Summary> {
  const r = await query<Record<string, number | null>>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN Status=N'Done' THEN 1 ELSE 0 END) AS done,
       SUM(CASE WHEN Status<>N'Done' AND DueDate < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS overdue,
       SUM(CASE WHEN Status=N'Done' AND DueDate IS NOT NULL AND CAST(CompletedAt AS DATE) <= DueDate THEN 1 ELSE 0 END) AS onTime,
       SUM(CASE WHEN Status=N'Done' AND DueDate IS NOT NULL THEN 1 ELSE 0 END) AS doneWithDue,
       AVG(CASE WHEN Status=N'Done' AND CompletedAt IS NOT NULL
                THEN CAST(DATEDIFF(DAY, CreatedAt, CompletedAt) AS FLOAT) END) AS avgDays
     FROM Tasks WHERE ProjectId=@projectId`, { projectId });
  const s = r[0];
  const withDue = Number(s.doneWithDue ?? 0);
  return {
    total: Number(s.total ?? 0), done: Number(s.done ?? 0), overdue: Number(s.overdue ?? 0),
    onTimeRate: withDue > 0 ? Math.round((Number(s.onTime ?? 0) / withDue) * 100) : null,
    avgDays: s.avgDays == null ? null : Math.round(Number(s.avgDays) * 10) / 10,
  };
}

export async function statusCounts(projectId: number) {
  return query<{ status: string; count: number }>(
    `SELECT Status AS status, COUNT(*) AS count FROM Tasks WHERE ProjectId=@projectId GROUP BY Status`, { projectId });
}

/** Khối lượng việc từng thành viên; RANK() xếp hạng theo số task đã hoàn thành. */
export async function workload(projectId: number) {
  return query<Workload>(
    `SELECT u.FullName AS name,
       SUM(CASE WHEN t.Status<>N'Done' THEN 1 ELSE 0 END) AS [open],
       SUM(CASE WHEN t.Status=N'Done' THEN 1 ELSE 0 END) AS done,
       SUM(CASE WHEN t.Status<>N'Done' AND t.DueDate < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS overdue,
       RANK() OVER (ORDER BY SUM(CASE WHEN t.Status=N'Done' THEN 1 ELSE 0 END) DESC) AS doneRank
     FROM ProjectMembers pm
     JOIN Users u ON u.Id = pm.UserId
     LEFT JOIN TaskAssignees ta ON ta.UserId = u.Id
     LEFT JOIN Tasks t ON t.Id = ta.TaskId AND t.ProjectId = pm.ProjectId
     WHERE pm.ProjectId=@projectId
     GROUP BY u.Id, u.FullName
     ORDER BY doneRank, u.FullName`, { projectId });
}

const addDays = (s: string, n: number) => {
  const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Burndown: số task còn lại cuối mỗi ngày + đường lý tưởng (tuyến tính về 0 vào ngày kết thúc dự kiến). */
export async function burndown(projectId: number) {
  const range = await query<{ minCreated: string | null; maxDue: string | null }>(
    `SELECT CONVERT(varchar(10), MIN(CAST(CreatedAt AS DATE)), 23) AS minCreated,
            CONVERT(varchar(10), MAX(DueDate), 23) AS maxDue FROM Tasks WHERE ProjectId=@projectId`, { projectId });
  const today = todayStr();
  if (!range[0]?.minCreated) return { days: [] as string[], actual: [] as (number | null)[], ideal: [] as number[] };

  let from = range[0].minCreated;
  if (from < addDays(today, -29)) from = addDays(today, -29);
  let to = range[0].maxDue && range[0].maxDue > today ? range[0].maxDue : today;
  if (to > addDays(from, 59)) to = addDays(from, 59);

  const rows = await query<{ day: string; remaining: number }>(
    `WITH days AS (
        SELECT CAST(@from AS DATE) AS d
        UNION ALL SELECT DATEADD(DAY, 1, d) FROM days WHERE d < CAST(@to AS DATE))
     SELECT CONVERT(varchar(10), days.d, 23) AS day,
        (SELECT COUNT(*) FROM Tasks t
          WHERE t.ProjectId=@projectId AND CAST(t.CreatedAt AS DATE) <= days.d
            AND (t.CompletedAt IS NULL OR CAST(t.CompletedAt AS DATE) > days.d)) AS remaining
     FROM days ORDER BY days.d OPTION (MAXRECURSION 400)`, { from, to, projectId });

  const n = rows.length;
  const start = rows[0]?.remaining ?? 0;
  return {
    days: rows.map((r) => r.day),
    actual: rows.map((r) => (r.day <= today ? r.remaining : null)),
    ideal: rows.map((_, i) => Math.round(start * (1 - i / Math.max(1, n - 1)) * 10) / 10),
  };
}
