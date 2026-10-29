'use client';
import { useApi } from './useApi';

export default function CommentForm({ taskId }: { taskId: number }) {
  const { call, error, busy } = useApi();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await call(`/api/tasks/${taskId}/comments`, 'POST', { content: new FormData(form).get('content') })) form.reset();
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      <textarea name="content" rows={2} className="input" placeholder="Viết bình luận..." required maxLength={2000} />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn" disabled={busy}>Gửi bình luận</button>
    </form>
  );
}
