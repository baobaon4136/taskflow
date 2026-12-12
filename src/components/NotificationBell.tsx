'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Item { id: number; taskId: number | null; message: string; isRead: boolean; createdAt: string }
interface Due { taskId: number; title: string; dueDate: string; overdue: boolean }
interface Data { items: Item[]; unread: number; dueSoon: Due[] }

export default function NotificationBell() {
  const [data, setData] = useState<Data>({ items: [], unread: 0, dueSoon: [] });
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' });
      if (res.ok) setData(await res.json());
    } catch { /* bỏ qua lỗi mạng tạm thời */ }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // làm mới mỗi 30 giây
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) { await load(); }
  }

  async function markRead() {
    await fetch('/api/notifications', { method: 'POST' });
    load();
  }

  const badge = data.unread + data.dueSoon.length;
  return (
    <div ref={box} className="relative">
      <button onClick={toggle} className="btn-ghost relative" aria-label="Thông báo">
        🔔
        {badge > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{badge > 9 ? '9+' : badge}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-[70vh] w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-xl dark:border-slate-600 dark:bg-panel">
          {data.dueSoon.length > 0 && (
            <div className="mb-3">
              <p className="label">Sắp đến hạn / trễ hạn</p>
              <ul className="space-y-1">
                {data.dueSoon.map((d) => (
                  <li key={d.taskId}>
                    <Link href={`/tasks/${d.taskId}`} onClick={() => setOpen(false)} className="block rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-700">
                      <span className={d.overdue ? 'font-semibold text-red-400' : 'text-amber-400'}>{d.overdue ? '⚠ Trễ hạn' : '⏰ Sắp hạn'} {d.dueDate}</span>
                      <br />{d.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mb-1 flex items-center justify-between">
            <p className="label !mb-0">Thông báo</p>
            {data.unread > 0 && <button onClick={markRead} className="text-xs text-teal-400 hover:underline">Đánh dấu đã đọc</button>}
          </div>
          {data.items.length === 0 && <p className="text-slate-500 dark:text-slate-400">Chưa có thông báo.</p>}
          <ul className="space-y-1">
            {data.items.map((n) => {
              const inner = (
                <>
                  <span className={n.isRead ? '' : 'font-semibold'}>{n.message}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{n.createdAt}</span>
                </>
              );
              return (
                <li key={n.id} className={`rounded p-1 ${n.isRead ? '' : 'bg-teal-500/10'}`}>
                  {n.taskId
                    ? <Link href={`/tasks/${n.taskId}`} onClick={() => setOpen(false)}>{inner}</Link>
                    : inner}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
