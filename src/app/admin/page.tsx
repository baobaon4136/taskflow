import { requireAdmin } from '@/lib/auth';
import { listUsers, systemStats } from '@/data/users';
import Link from 'next/link';
import AdminUserRow from '@/components/AdminUserRow';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const me = await requireAdmin();
  const [users, s] = await Promise.all([listUsers(), systemStats()]);
  const stats = [
    ['Người dùng', s.users], ['Dự án', s.projects], ['Công việc', s.tasks],
    ['Trễ hạn', s.overdue], ['Bình luận', s.comments], ['Dung lượng file (MB)', (s.storageBytes / 1048576).toFixed(2)],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Quản trị hệ thống</h1>
        <Link href="/admin/audit" className="btn">📜 Nhật ký hệ thống</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {stats.map(([label, value]) => (
          <div key={label as string} className="card text-center">
            <div className="text-2xl font-bold text-teal-400">{value}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
          </div>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr><th className="p-2">Họ tên</th><th className="p-2">Email</th><th className="p-2">Quyền hệ thống</th>
              <th className="p-2">Số dự án</th><th className="p-2">Trạng thái</th><th className="p-2">Thao tác</th></tr>
          </thead>
          <tbody>{users.map((u) => <AdminUserRow key={u.id} u={u} isSelf={u.id === me.id} />)}</tbody>
        </table>
      </div>
    </div>
  );
}
