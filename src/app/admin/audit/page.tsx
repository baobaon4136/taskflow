import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { listAudit, PAGE_SIZE } from '@/data/audit';

export const dynamic = 'force-dynamic';

const LABEL: Record<string, string> = {
  login: 'Đăng nhập', logout: 'Đăng xuất', login_failed: 'Đăng nhập sai', login_locked: 'Khoá tạm', login_blocked: 'Bị chặn',
  register: 'Đăng ký', password_change: 'Đổi mật khẩu', password_change_failed: 'Đổi MK thất bại', profile_update: 'Sửa hồ sơ',
  avatar_update: 'Đổi ảnh', admin_lock: 'Admin khoá', admin_unlock: 'Admin mở khoá', admin_role: 'Admin đổi quyền',
  admin_reset_password: 'Admin đặt lại MK', project_create: 'Tạo dự án', project_delete: 'Xoá dự án',
  project_archive: 'Lưu trữ dự án', project_restore: 'Khôi phục dự án', export: 'Xuất báo cáo',
};
const DANGER = new Set(['login_failed', 'login_locked', 'login_blocked', 'password_change_failed', 'project_delete', 'admin_lock', 'admin_reset_password']);

export default async function AuditPage({ searchParams }: { searchParams: { page?: string; action?: string; q?: string } }) {
  await requireAdmin();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const action = searchParams.action || undefined;
  const q = (searchParams.q ?? '').trim() || undefined;
  const { rows, total, actions } = await listAudit(page, action, q);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => `/admin/audit?page=${p}${action ? `&action=${action}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Nhật ký hệ thống</h1>
        <Link href="/admin" className="btn-ghost">← Quản trị</Link>
      </div>

      <form method="get" className="card flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1"><label className="label">Tìm (nội dung, tên, email)</label><input name="q" defaultValue={q ?? ''} className="input" /></div>
        <div><label className="label">Hành động</label>
          <select name="action" defaultValue={action ?? ''} className="input">
            <option value="">Tất cả</option>
            {actions.map((a) => <option key={a} value={a}>{LABEL[a] ?? a}</option>)}
          </select></div>
        <button className="btn">Lọc</button>
        {(action || q) && <Link href="/admin/audit" className="btn-ghost">Xoá lọc</Link>}
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr><th className="p-2">Thời gian</th><th className="p-2">Người thực hiện</th><th className="p-2">Hành động</th><th className="p-2">Chi tiết</th><th className="p-2">IP</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-slate-500">Không có bản ghi.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-200 align-top dark:border-slate-600/50">
                <td className="whitespace-nowrap p-2">{r.createdAt}</td>
                <td className="p-2">{r.fullName}{r.email && <span className="block text-xs text-slate-500 dark:text-slate-400">{r.email}</span>}</td>
                <td className="p-2"><span className={`badge ${DANGER.has(r.action) ? 'bg-red-500/15 text-red-400' : 'bg-teal-500/15 text-teal-400'}`}>{LABEL[r.action] ?? r.action}</span></td>
                <td className="p-2">{r.detail}</td>
                <td className="whitespace-nowrap p-2 text-xs text-slate-500 dark:text-slate-400">{r.ip ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span>{total} bản ghi · trang {page}/{pages}</span>
        <span className="flex gap-2">
          {page > 1 && <Link href={link(page - 1)} className="btn-ghost">← Trước</Link>}
          {page < pages && <Link href={link(page + 1)} className="btn-ghost">Sau →</Link>}
        </span>
      </div>
    </div>
  );
}
