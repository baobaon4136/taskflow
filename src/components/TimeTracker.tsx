'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApi } from './useApi';

interface Props {
  taskId: number; totalSeconds: number; perUser: { name: string; seconds: number }[];
  running: { elapsed: number } | null; elsewhere: { taskId: number; title: string } | null; disabled?: boolean;
}

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

export default function TimeTracker({ taskId, totalSeconds, perUser, running, elsewhere, disabled }: Props) {
  const { call, error, busy } = useApi();
  const [extra, setExtra] = useState(0); // số giây trôi qua kể từ lúc trang được tải (để đồng hồ chạy mượt)

  useEffect(() => {
    setExtra(0);
    if (!running) return;
    const t = setInterval(() => setExtra((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [running, totalSeconds]);

  const total = totalSeconds + (running ? extra : 0);

  async function addManual(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await call(`/api/tasks/${taskId}/time`, 'POST', { action: 'add', minutes: Number(new FormData(form).get('minutes')) })) form.reset();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">⏱ Thời gian làm việc</h2>
        <span className="font-mono text-lg font-semibold text-teal-400">{fmt(total)}</span>
      </div>

      {!disabled && (
        <div className="flex flex-wrap items-center gap-3">
          {running ? (
            <>
              <button className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50" disabled={busy}
                onClick={() => call(`/api/tasks/${taskId}/time`, 'POST', { action: 'stop' })}>■ Dừng</button>
              <span className="text-sm text-emerald-400">● Đang bấm giờ: <span className="font-mono">{fmt(running.elapsed + extra)}</span></span>
            </>
          ) : (
            <button className="btn" disabled={busy} onClick={() => call(`/api/tasks/${taskId}/time`, 'POST', { action: 'start' })}>▶ Bắt đầu bấm giờ</button>
          )}
          <form onSubmit={addManual} className="flex items-center gap-2">
            <input name="minutes" type="number" min={1} max={1440} required className="input !w-24" placeholder="phút" />
            <button className="btn-ghost" disabled={busy}>+ Thêm thủ công</button>
          </form>
        </div>
      )}

      {elsewhere && !running && (
        <p className="text-xs text-amber-400">
          Bạn đang bấm giờ ở công việc khác (<Link href={`/tasks/${elsewhere.taskId}`} className="underline">{elsewhere.title}</Link>). Bắt đầu ở đây sẽ tự dừng đồng hồ đó.
        </p>
      )}
      {perUser.length > 0 && (
        <ul className="space-y-1 text-sm">
          {perUser.map((p) => (
            <li key={p.name} className="flex justify-between border-t border-slate-200 pt-1 dark:border-slate-600/50">
              <span>{p.name}</span><span className="font-mono text-slate-500 dark:text-slate-400">{fmt(p.seconds)}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
