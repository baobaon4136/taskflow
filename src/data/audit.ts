import { query } from '@/lib/db';

export const PAGE_SIZE = 30;

export interface AuditRow { id: number; createdAt: string; fullName: string; email: string | null; action: string; detail: string; ip: string | null }

export async function listAudit(page: number, action?: string, q?: string) {
  const params: Record<string, unknown> = {
    action: action || null,
    q: q ? '%' + q.slice(0, 80).replace(/[\\%_\[]/g, (c) => '\\' + c) + '%' : null,
    offset: (Math.max(1, page) - 1) * PAGE_SIZE, size: PAGE_SIZE,
  };
  const where = `WHERE (@action IS NULL OR a.Action=@action)
      AND (@q IS NULL OR a.Detail COLLATE Vietnamese_CI_AI LIKE @q ESCAPE '\\' OR u.Email COLLATE Vietnamese_CI_AI LIKE @q ESCAPE '\\' OR u.FullName COLLATE Vietnamese_CI_AI LIKE @q ESCAPE '\\')`;
  const [rows, total, actions] = await Promise.all([
    query<AuditRow>(
      `SELECT a.Id AS id, CONVERT(varchar(19), a.CreatedAt, 120) AS createdAt, ISNULL(u.FullName, N'(chưa xác định)') AS fullName,
              u.Email AS email, a.Action AS action, a.Detail AS detail, a.Ip AS ip
       FROM AuditLogs a LEFT JOIN Users u ON u.Id=a.UserId ${where}
       ORDER BY a.CreatedAt DESC, a.Id DESC OFFSET @offset ROWS FETCH NEXT @size ROWS ONLY`, params),
    query<{ n: number }>(`SELECT COUNT(*) AS n FROM AuditLogs a LEFT JOIN Users u ON u.Id=a.UserId ${where}`, params),
    query<{ action: string }>(`SELECT DISTINCT Action AS action FROM AuditLogs ORDER BY Action`),
  ]);
  return { rows, total: total[0].n, actions: actions.map((a) => a.action) };
}
