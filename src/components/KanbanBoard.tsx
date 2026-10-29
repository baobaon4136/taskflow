'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { STATUSES, type Status, type Task } from '@/lib/types';
import { PRIORITY_STYLE, isOverdue } from '@/lib/utils';

const COLUMN_STYLE: Record<Status, string> = {
  'To Do': 'border-t-slate-400',
  'In Progress': 'border-t-blue-400',
  'In Review': 'border-t-amber-400',
  Done: 'border-t-emerald-400',
};

export default function KanbanBoard({ initialTasks }: { initialTasks: Task[] }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [dragId, setDragId] = useState<number | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [error, setError] = useState('');

  // Đồng bộ lại khi SSR gửi dữ liệu mới (router.refresh / đổi bộ lọc)
  useEffect(() => setTasks(initialTasks), [initialTasks]);

  async function drop(status: Status) {
    setOver(null);
    const task = tasks.find((t) => t.id === dragId);
    setDragId(null);
    if (!task || task.status === status) return;

    const previous = tasks;
    setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, status } : t))); // cập nhật lạc quan
    setError('');
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setTasks(previous); // hoàn tác nếu server từ chối
      setError((await res.json().catch(() => ({}))).error ?? 'Không cập nhật được trạng thái');
    }
  }

  return (
    <div>
      {error && <p className="mb-2 rounded bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((status) => {
          const list = tasks.filter((t) => t.status === status);
          return (
            <div key={status}
              onDragOver={(e) => { e.preventDefault(); setOver(status); }}
              onDragLeave={() => setOver((o) => (o === status ? null : o))}
              onDrop={() => drop(status)}
              className={`min-h-[200px] rounded-xl border-t-4 bg-slate-200/60 p-3 dark:bg-slate-800/60 ${COLUMN_STYLE[status]}
                ${over === status ? 'ring-2 ring-indigo-500' : ''}`}>
              <div className="mb-3 flex items-center justify-between text-sm font-semibold">
                <span>{status}</span>
                <span className="badge bg-slate-300 dark:bg-slate-700">{list.length}</span>
              </div>
              <div className="space-y-3">
                {list.map((t) => {
                  const late = isOverdue(t.status, t.dueDate);
                  return (
                    <div key={t.id} draggable onDragStart={() => setDragId(t.id)} onDragEnd={() => { setDragId(null); setOver(null); }}
                      className={`card cursor-grab p-3 active:cursor-grabbing ${dragId === t.id ? 'opacity-40' : ''}
                        ${late ? 'border-red-500 bg-red-500/10 dark:border-red-500 dark:bg-red-500/10' : ''}`}>
                      <Link href={`/tasks/${t.id}`} className="block text-sm font-medium hover:text-indigo-400">{t.title}</Link>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className={`badge ${PRIORITY_STYLE[t.priority]}`}>{t.priority}</span>
                        {t.dueDate && (
                          <span className={late ? 'font-semibold text-red-400' : 'text-slate-500 dark:text-slate-400'}>
                            {late ? '⚠ Trễ hạn ' : '📅 '}{t.dueDate}
                          </span>
                        )}
                      </div>
                      {t.assigneeNames && <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">👤 {t.assigneeNames}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
