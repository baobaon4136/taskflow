'use client';
import { useApi } from './useApi';
import type { Subtask } from '@/lib/types';

export default function SubtaskList({ taskId, items }: { taskId: number; items: Subtask[] }) {
  const { call, error, busy } = useApi();
  const done = items.filter((s) => s.isDone).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const title = String(new FormData(form).get('title') ?? '');
    if (await call(`/api/tasks/${taskId}/subtasks`, 'POST', { title })) form.reset();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Việc con ({done}/{items.length})</h2>
        {items.length > 0 && <span className="text-xs text-slate-500 dark:text-slate-400">{pct}%</span>}
      </div>
      {items.length > 0 && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      <ul className="space-y-1">
        {items.map((s) => (
          <li key={s.id} className="group flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-100 dark:hover:bg-slate-700/50">
            <input type="checkbox" className="h-4 w-4 accent-teal-500" checked={s.isDone} disabled={busy}
              onChange={(e) => call(`/api/subtasks/${s.id}`, 'PATCH', { isDone: e.target.checked })} />
            <span className={`flex-1 text-sm ${s.isDone ? 'text-slate-500 line-through' : ''}`}>{s.title}</span>
            <button className="text-xs text-red-400 opacity-0 hover:underline group-hover:opacity-100 focus:opacity-100" disabled={busy}
              onClick={() => call(`/api/subtasks/${s.id}`, 'DELETE')}>Xoá</button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <input name="title" className="input" placeholder="Thêm việc con…" required maxLength={200} />
        <button className="btn" disabled={busy}>Thêm</button>
      </form>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
