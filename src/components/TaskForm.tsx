'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PRIORITIES, type LabelRef, type Task } from '@/lib/types';
import LabelChip from './LabelChip';
import { useApi } from './useApi';

interface Member { userId: number; fullName: string }

export default function TaskForm({ projectId, members, labels = [], task }: { projectId: number; members: Member[]; labels?: LabelRef[]; task?: Task }) {
  const { call, error, busy } = useApi();
  const router = useRouter();
  const [open, setOpen] = useState(!!task);
  const selected = new Set((task?.assigneeIds ?? '').split(',').filter(Boolean).map(Number));
  const selectedLabels = new Set((task?.labels ?? []).map((l) => l.id));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const body = {
      title: fd.get('title'), description: fd.get('description'), priority: fd.get('priority'),
      startDate: fd.get('startDate'), dueDate: fd.get('dueDate'),
      assigneeIds: fd.getAll('assigneeIds').map(Number),
      labelIds: fd.getAll('labelIds').map(Number),
    };
    const done = task
      ? await call(`/api/tasks/${task.id}`, 'PATCH', body)
      : await call(`/api/projects/${projectId}/tasks`, 'POST', body);
    if (done && !task) { form.reset(); setOpen(false); router.refresh(); }
  }

  if (!open) return <button className="btn" onClick={() => setOpen(true)}>+ Thêm công việc</button>;

  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="font-semibold">{task ? 'Chỉnh sửa công việc' : 'Công việc mới'}</h2>
      <div><label className="label">Tiêu đề</label><input name="title" className="input" defaultValue={task?.title} required maxLength={200} /></div>
      <div><label className="label">Mô tả</label><textarea name="description" rows={3} className="input" defaultValue={task?.description ?? ''} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className="label">Ưu tiên</label>
          <select name="priority" className="input" defaultValue={task?.priority ?? 'Medium'}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select></div>
        <div><label className="label">Bắt đầu</label><input type="date" name="startDate" className="input" defaultValue={task?.startDate ?? ''} /></div>
        <div><label className="label">Deadline</label><input type="date" name="dueDate" className="input" defaultValue={task?.dueDate ?? ''} /></div>
      </div>
      <div>
        <label className="label">Người thực hiện</label>
        <div className="flex flex-wrap gap-3">
          {members.map((m) => (
            <label key={m.userId} className="flex items-center gap-1 text-sm">
              <input type="checkbox" name="assigneeIds" value={m.userId} defaultChecked={selected.has(m.userId)} /> {m.fullName}
            </label>
          ))}
        </div>
      </div>
      {labels.length > 0 && (
        <div>
          <label className="label">Nhãn</label>
          <div className="flex flex-wrap gap-3">
            {labels.map((l) => (
              <label key={l.id} className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" name="labelIds" value={l.id} defaultChecked={selectedLabels.has(l.id)} /> <LabelChip label={l} />
              </label>
            ))}
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button className="btn" disabled={busy}>{task ? 'Lưu thay đổi' : 'Tạo công việc'}</button>
        {!task && <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Huỷ</button>}
      </div>
    </form>
  );
}
