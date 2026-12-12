'use client';
import { useState } from 'react';
import { useApi } from './useApi';
import Avatar from './Avatar';

export default function AdminUserRow({ u, isSelf }: {
  u: { id: number; fullName: string; email: string; systemRole: 'Admin' | 'User'; isActive: boolean; projectCount: number; createdAt: string; lockMinutes: number; avatarFile: string | null };
  isSelf: boolean;
}) {
  const { call, busy, error } = useApi();
  const [temp, setTemp] = useState('');
  const patch = (b: object) => call(`/api/admin/users/${u.id}`, 'PATCH', b);

  async function reset() {
    if (!confirm(`Đặt lại mật khẩu cho ${u.email}?\nHệ thống sẽ tạo mật khẩu tạm và bắt người này đổi khi đăng nhập.`)) return;
    const res = await fetch(`/api/admin/users/${u.id}/reset-password`, { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    if (res.ok) setTemp(body.tempPassword); else alert(body.error ?? 'Không đặt lại được');
  }

  return (
    <tr className="border-t border-slate-200 dark:border-slate-600/50">
      <td className="p-2"><span className="flex items-center gap-2"><Avatar name={u.fullName} size={28} src={u.avatarFile ? `/api/users/${u.id}/avatar?v=${u.avatarFile}` : null} />{u.fullName}</span></td>
      <td className="p-2">{u.email}</td>
      <td className="p-2">{u.systemRole}</td>
      <td className="p-2 text-center">{u.projectCount}</td>
      <td className="p-2">
        {u.isActive ? <span className="text-emerald-400">Hoạt động</span> : <span className="text-red-400">Bị khoá</span>}
        {u.lockMinutes > 0 && <span className="ml-1 badge bg-amber-500/15 text-amber-400">Khoá tạm {u.lockMinutes}′</span>}
      </td>
      <td className="space-y-1 p-2">
        {!isSelf && (
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" disabled={busy} onClick={() => patch({ isActive: !u.isActive })}>{u.isActive ? 'Khoá' : 'Mở khoá'}</button>
            {u.isActive && u.lockMinutes > 0 && <button className="btn-ghost" disabled={busy} onClick={() => patch({ isActive: true })}>Gỡ khoá tạm</button>}
            <button className="btn-ghost" disabled={busy} onClick={() => patch({ systemRole: u.systemRole === 'Admin' ? 'User' : 'Admin' })}>
              {u.systemRole === 'Admin' ? 'Hạ xuống User' : 'Nâng lên Admin'}
            </button>
            <button className="btn-ghost" disabled={busy} onClick={reset}>Đặt lại mật khẩu</button>
          </div>
        )}
        {temp && (
          <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-2 text-xs">
            Mật khẩu tạm (chỉ hiện một lần): <code className="select-all rounded bg-slate-900/60 px-1.5 py-0.5 text-amber-300">{temp}</code>
          </div>
        )}
        {error && <span className="text-xs text-red-400">{error}</span>}
      </td>
    </tr>
  );
}
