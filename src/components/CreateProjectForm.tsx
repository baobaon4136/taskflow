'use client';
import { useRouter } from 'next/navigation';
import { useApi } from './useApi';
import { TEMPLATES } from '@/lib/templates';

export default function CreateProjectForm({ workspaces }: { workspaces: { id: number; name: string }[] }) {
  const { call, error, busy } = useApi();
  const router = useRouter();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));
    if (await call('/api/projects', 'POST', { ...d, workspaceId: Number(d.workspaceId) })) form.reset();
    router.refresh();
  }
  if (workspaces.length === 0)
    return <div className="card text-sm text-slate-500 dark:text-slate-400">Hãy tạo workspace trước khi tạo dự án.</div>;
  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="font-semibold">Tạo dự án mới</h2>
      <select name="workspaceId" className="input">
        {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
      <input name="name" className="input" placeholder="Tên dự án" required />
      <div>
        <label className="label">Bắt đầu từ mẫu</label>
        <select name="templateKey" className="input">
          <option value="">Dự án trống</option>
          {TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.name} ({t.tasks.length} việc, {t.labels.length} nhãn)</option>)}
        </select>
      </div>
      <textarea name="description" className="input" rows={2} placeholder="Mô tả (không bắt buộc)" />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn" disabled={busy}>Tạo dự án</button>
    </form>
  );
}
