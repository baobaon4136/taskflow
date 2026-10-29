'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AttachmentUpload({ taskId }: { taskId: number }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setError('');
    const res = await fetch(`/api/tasks/${taskId}/attachments`, { method: 'POST', body: new FormData(form) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? 'Tải lên thất bại');
    form.reset(); router.refresh();
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input type="file" name="file" required className="text-sm" />
      <button className="btn" disabled={busy}>Tải lên</button>
      {error && <span className="text-sm text-red-400">{error}</span>}
    </form>
  );
}
