import { headers } from 'next/headers';
import { query } from './db';

/** Ghi nhật ký hệ thống. Không bao giờ làm hỏng thao tác chính: lỗi ghi log bị bỏ qua. */
export async function audit(userId: number | null, action: string, detail: string) {
  try {
    const h = headers();
    const ip = (h.get('x-forwarded-for')?.split(',')[0] ?? h.get('x-real-ip') ?? '').trim().slice(0, 45) || null;
    await query(`INSERT INTO AuditLogs(UserId, Action, Detail, Ip) VALUES(@userId, @action, @detail, @ip)`,
      { userId, action, detail: detail.slice(0, 500), ip });
  } catch { /* bỏ qua */ }
}
