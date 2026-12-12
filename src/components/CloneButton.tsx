'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function CloneButton({ taskId }: { taskId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function clone() {
    setBusy(true); setError('');
    const res = await fetch(`/api/tasks/${taskId}/clone`, { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(body.error ?? 'Không nhân bản được');
    router.push(`/tasks/${body.id}`);
    router.refresh();
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button className="btn-ghost" onClick={clone} disabled={busy} title="Tạo bản sao gồm người thực hiện, nhãn và việc con">⧉ {busy ? 'Đang nhân bản…' : 'Nhân bản'}</button>
      {error && <span className="text-xs text-red-400">{error}</span>}
    </span>
  );
}
