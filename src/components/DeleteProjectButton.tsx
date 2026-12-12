'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function DeleteProjectButton({ projectId, name }: { projectId: number; name: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function remove() {
    const typed = prompt(`Xoá dự án sẽ xoá vĩnh viễn mọi công việc, bình luận, tệp đính kèm và lịch sử.\n\nGõ đúng tên dự án để xác nhận:\n${name}`);
    if (typed === null) return;
    if (typed.trim() !== name.trim()) { setError('Tên nhập vào không khớp, dự án chưa bị xoá.'); return; }
    setBusy(true); setError('');
    const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
    if (res.ok) { router.push('/dashboard'); router.refresh(); return; }
    setBusy(false);
    setError((await res.json().catch(() => ({}))).error ?? 'Không xoá được dự án');
  }

  return (
    <div className="card border-red-500/40">
      <h2 className="font-semibold text-red-400">Vùng nguy hiểm</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Xoá dự án là vĩnh viễn và không thể khôi phục.</p>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      <button onClick={remove} disabled={busy}
        className="mt-3 rounded-lg border border-red-500 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500 hover:text-white disabled:opacity-50">
        Xoá dự án này
      </button>
    </div>
  );
}
