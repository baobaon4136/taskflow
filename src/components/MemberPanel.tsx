'use client';
import { useApi } from './useApi';
import Avatar from './Avatar';

interface Member { userId: number; fullName: string; email: string; role: 'Manager' | 'Member' }

export default function MemberPanel({ projectId, members, canManage }: { projectId: number; members: Member[]; canManage: boolean }) {
  const { call, error, busy } = useApi();

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await call(`/api/projects/${projectId}/members`, 'POST', { email: new FormData(form).get('email') })) form.reset();
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">Thành viên ({members.length})</h2>
      <ul className="space-y-2 text-sm">
        {members.map((m) => (
          <li key={m.userId} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2"><Avatar name={m.fullName} size={30} /><span>{m.fullName}<span className="block text-xs text-slate-500 dark:text-slate-400">{m.email}</span></span></span>
            {m.role === 'Manager'
              ? <span className="badge bg-teal-500/15 text-teal-400">Quản lý</span>
              : canManage && (
                <button className="text-xs text-red-400 hover:underline" disabled={busy}
                  onClick={() => confirm(`Xoá ${m.fullName} khỏi dự án?`) && call(`/api/projects/${projectId}/members?userId=${m.userId}`, 'DELETE')}>
                  Xoá
                </button>)}
          </li>
        ))}
      </ul>
      {canManage && (
        <form onSubmit={add} className="flex gap-2">
          <input name="email" type="email" className="input" placeholder="Email người được mời" required />
          <button className="btn" disabled={busy}>Mời</button>
        </form>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
