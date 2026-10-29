'use client';
import { useApi } from './useApi';

export default function CreateWorkspaceForm() {
  const { call, error, busy } = useApi();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name'));
    if (await call('/api/workspaces', 'POST', { name })) form.reset();
  }
  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="font-semibold">Tạo Workspace</h2>
      <input name="name" className="input" placeholder="Tên workspace" required />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn" disabled={busy}>Tạo workspace</button>
    </form>
  );
}
