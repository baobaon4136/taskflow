'use client';
import { useApi } from './useApi';

export default function AdminUserRow({ u, isSelf }: {
  u: { id: number; fullName: string; email: string; systemRole: 'Admin' | 'User'; isActive: boolean; projectCount: number; createdAt: string };
  isSelf: boolean;
}) {
  const { call, busy, error } = useApi();
  const patch = (b: object) => call(`/api/admin/users/${u.id}`, 'PATCH', b);
  return (
    <tr className="border-t border-slate-200 dark:border-slate-600/50">
      <td className="p-2">{u.fullName}</td>
      <td className="p-2">{u.email}</td>
      <td className="p-2">{u.systemRole}</td>
      <td className="p-2 text-center">{u.projectCount}</td>
      <td className="p-2">{u.isActive ? <span className="text-emerald-400">Hoạt động</span> : <span className="text-red-400">Bị khoá</span>}</td>
      <td className="space-x-2 p-2">
        {!isSelf && (
          <>
            <button className="btn-ghost" disabled={busy} onClick={() => patch({ isActive: !u.isActive })}>{u.isActive ? 'Khoá' : 'Mở khoá'}</button>
            <button className="btn-ghost" disabled={busy} onClick={() => patch({ systemRole: u.systemRole === 'Admin' ? 'User' : 'Admin' })}>
              {u.systemRole === 'Admin' ? 'Hạ xuống User' : 'Nâng lên Admin'}
            </button>
          </>
        )}
        {error && <span className="text-xs text-red-400">{error}</span>}
      </td>
    </tr>
  );
}
