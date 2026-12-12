'use client';
import Link from 'next/link';
import { useApi } from './useApi';
import type { Status } from '@/lib/types';

interface Dep { id: number; title: string; status: Status; dueDate: string | null }

const DOT: Record<Status, string> = { 'To Do': 'bg-slate-400', 'In Progress': 'bg-blue-400', 'In Review': 'bg-amber-400', Done: 'bg-emerald-400' };

export default function DependencyPanel({ taskId, blockedBy, blocking, candidates, canEdit }: {
  taskId: number; blockedBy: Dep[]; blocking: Dep[]; candidates: { id: number; title: string }[]; canEdit: boolean;
}) {
  const { call, error, busy } = useApi();
  const waiting = blockedBy.filter((d) => d.status !== 'Done').length;

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const dependsOnId = Number(new FormData(form).get('dependsOnId'));
    if (dependsOnId && (await call(`/api/tasks/${taskId}/dependencies`, 'POST', { dependsOnId }))) form.reset();
  }

  const Row = ({ d, removable }: { d: Dep; removable?: boolean }) => (
    <li className="flex items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700/50">
      <Link href={`/tasks/${d.id}`} className="flex min-w-0 items-center gap-2 hover:text-teal-400">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[d.status]}`} />
        <span className={`truncate ${d.status === 'Done' ? 'text-slate-500 line-through' : ''}`}>{d.title}</span>
        <span className="shrink-0 text-xs text-slate-500">{d.status}</span>
      </Link>
      {removable && canEdit && (
        <button className="shrink-0 text-xs text-red-400 hover:underline" disabled={busy}
          onClick={() => call(`/api/tasks/${taskId}/dependencies?dependsOnId=${d.id}`, 'DELETE')}>Gỡ</button>
      )}
    </li>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">🔗 Phụ thuộc</h2>
        {waiting > 0 && <span className="badge bg-amber-500/15 text-amber-400">🔒 Đang chờ {waiting} việc</span>}
      </div>

      <div>
        <p className="label">Cần hoàn thành trước ({blockedBy.length})</p>
        {blockedBy.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Không phụ thuộc công việc nào.</p>
          : <ul className="space-y-0.5">{blockedBy.map((d) => <Row key={d.id} d={d} removable />)}</ul>}
      </div>

      {canEdit && candidates.length > 0 && (
        <form onSubmit={add} className="flex gap-2">
          <select name="dependsOnId" className="input" defaultValue="" required>
            <option value="" disabled>Chọn công việc phải xong trước…</option>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <button className="btn" disabled={busy}>Thêm</button>
        </form>
      )}

      {blocking.length > 0 && (
        <div>
          <p className="label">Đang chặn ({blocking.length})</p>
          <ul className="space-y-0.5">{blocking.map((d) => <Row key={d.id} d={d} />)}</ul>
        </div>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">Công việc chỉ kéo sang Done được khi mọi công việc nó phụ thuộc đã Done.</p>
    </div>
  );
}
