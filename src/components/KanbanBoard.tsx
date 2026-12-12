'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { STATUSES, type Status, type Task } from '@/lib/types';
import { PRIORITY_STYLE, isOverdue } from '@/lib/utils';
import { AvatarStack } from './Avatar';
import LabelChip from './LabelChip';
import { EmptyColumn } from './illustrations';

const COLUMN_DOT: Record<Status, string> = { 'To Do': 'bg-slate-400', 'In Progress': 'bg-blue-400', 'In Review': 'bg-amber-400', Done: 'bg-emerald-400' };
const COLUMN_ICON: Record<Status, string> = { 'To Do': '📋', 'In Progress': '⚡', 'In Review': '👀', Done: '✅' };
const PRIORITY_BORDER: Record<string, string> = { High: 'border-l-red-400', Medium: 'border-l-amber-400', Low: 'border-l-emerald-400' };

const COLUMN_STYLE: Record<Status, string> = {
  'To Do': 'border-t-slate-400',
  'In Progress': 'border-t-blue-400',
  'In Review': 'border-t-amber-400',
  Done: 'border-t-emerald-400',
};

interface Props { projectId: number; currentUserId: number; initialTasks: Task[]; filtered: boolean; readOnly?: boolean }

export default function KanbanBoard({ projectId, currentUserId, initialTasks, filtered, readOnly = false }: Props) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overCol, setOverCol] = useState<Status | null>(null);
  const [overCard, setOverCard] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const dragging = useRef(false);
  const pending = useRef(false);

  // Đồng bộ lại khi SSR gửi dữ liệu mới (router.refresh / đổi bộ lọc)
  useEffect(() => setTasks(initialTasks), [initialTasks]);

  // Real-time: nghe Server-Sent Events, khi người khác thay đổi thì nạp lại dữ liệu SSR
  useEffect(() => {
    const es = new EventSource(`/api/projects/${projectId}/events`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false); // EventSource tự kết nối lại sau 3 giây
    es.addEventListener('change', (ev) => {
      const data = JSON.parse((ev as MessageEvent).data) as { by: number };
      if (data.by === currentUserId) return; // thay đổi do chính mình đã được cập nhật lạc quan
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (dragging.current) pending.current = true; // đang kéo dở thì hoãn
        else router.refresh();
      }, 300);
    });
    return () => { clearTimeout(timer); es.close(); };
  }, [projectId, currentUserId, router]);

  function endDrag() {
    dragging.current = false;
    setDragId(null); setOverCol(null); setOverCard(null);
    if (pending.current) { pending.current = false; router.refresh(); }
  }

  async function drop(status: Status) {
    const task = tasks.find((t) => t.id === dragId);
    const targetCard = overCard;
    endDrag();
    if (!task || readOnly) return;
    if (filtered && task.status === status) return; // đang lọc: chỉ cho đổi cột, không sắp xếp lại

    const col = tasks.filter((t) => t.status === status && t.id !== task.id);
    let idx = targetCard != null ? col.findIndex((t) => t.id === targetCard) : -1;
    if (idx < 0) idx = col.length; // thả vào vùng trống = cuối cột
    const newCol = [...col.slice(0, idx), { ...task, status }, ...col.slice(idx)];

    const before = tasks.filter((t) => t.status === status).map((t) => t.id).join();
    if (task.status === status && before === newCol.map((t) => t.id).join()) return;

    const previous = tasks;
    setTasks([...tasks.filter((t) => t.status !== status && t.id !== task.id), ...newCol]); // cập nhật lạc quan
    setError('');
    const res = await fetch(`/api/projects/${projectId}/move`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: task.id, status, orderedIds: filtered ? undefined : newCol.map((t) => t.id) }),
    });
    if (!res.ok) {
      setTasks(previous); // hoàn tác nếu server từ chối
      setError((await res.json().catch(() => ({}))).error ?? 'Không cập nhật được vị trí');
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className={live ? 'text-emerald-400' : 'text-slate-500'}>{live ? '● Đang cập nhật trực tiếp' : '○ Mất kết nối trực tiếp, đang thử lại…'}</span>
        {filtered && <span className="text-slate-500 dark:text-slate-400">Đang lọc: chỉ có thể đổi cột, chưa sắp xếp thứ tự</span>}
      </div>
      {error && <p className="mb-2 rounded bg-red-500/10 p-2 text-sm text-red-400">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((status) => {
          const list = tasks.filter((t) => t.status === status);
          return (
            <div key={status}
              onDragOver={(e) => { e.preventDefault(); setOverCol(status); setOverCard(null); }}
              onDragLeave={() => setOverCol((o) => (o === status ? null : o))}
              onDrop={(e) => { e.preventDefault(); drop(status); }}
              className={`min-h-[200px] rounded-2xl border-t-4 bg-slate-200/60 p-3 shadow-inner transition-shadow dark:bg-slate-900/30 ${COLUMN_STYLE[status]}
                ${overCol === status ? 'ring-2 ring-teal-500' : ''}`}>
              <div className="mb-3 flex items-center justify-between text-sm font-semibold">
                <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${COLUMN_DOT[status]}`} />{COLUMN_ICON[status]} {status}</span>
                <span className="rounded-full bg-slate-300/80 px-2 py-0.5 text-xs dark:bg-slate-700/80">{list.length}</span>
              </div>
              <div className="space-y-3">
                {list.length === 0 && (
                  <div className="flex flex-col items-center gap-1 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    <EmptyColumn className="w-24" />Kéo thẻ vào đây
                  </div>
                )}
                {list.map((t) => {
                  const late = isOverdue(t.status, t.dueDate);
                  return (
                    <div key={t.id} draggable={!readOnly}
                      onDragStart={() => { dragging.current = true; setDragId(t.id); }}
                      onDragEnd={endDrag}
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverCol(status); setOverCard(t.id); }}
                      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); drop(status); }}
                      className={`card cursor-grab border-l-4 p-3 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:shadow-lg active:rotate-1 active:cursor-grabbing ${PRIORITY_BORDER[t.priority]} ${dragId === t.id ? 'opacity-40' : ''}
                        ${overCard === t.id && dragId !== t.id ? 'border-t-4 border-t-teal-500' : ''}
                        ${late ? 'border-red-500 bg-red-500/10 dark:border-red-500 dark:bg-red-500/10' : ''}`}>
                      <Link href={`/tasks/${t.id}`} draggable={false} className="block text-sm font-medium hover:text-teal-400">{t.title}</Link>
                      {t.labels.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">{t.labels.slice(0, 3).map((l) => <LabelChip key={l.id} label={l} />)}{t.labels.length > 3 && <span className="text-[11px] text-slate-500">+{t.labels.length - 3}</span>}</div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className={`badge ${PRIORITY_STYLE[t.priority]}`}>{t.priority}</span>
                        {t.blockedCount > 0 && <span className="text-amber-400" title="Đang chờ công việc khác hoàn thành">🔒 {t.blockedCount}</span>}
                        {t.subtaskTotal > 0 && (
                          <span className={t.subtaskDone === t.subtaskTotal ? 'text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>☑ {t.subtaskDone}/{t.subtaskTotal}</span>
                        )}
                        {t.dueDate && (
                          <span className={late ? 'font-semibold text-red-400' : 'text-slate-500 dark:text-slate-400'}>
                            {late ? '⚠ Trễ hạn ' : '📅 '}{t.dueDate}
                          </span>
                        )}
                      </div>
                      {t.assigneeNames && <div className="mt-3"><AvatarStack names={t.assigneeNames.split(', ')} size={24} /></div>}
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
