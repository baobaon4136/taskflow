'use client';
import { useState } from 'react';
import { LABEL_COLORS, type LabelRef } from '@/lib/types';
import { useApi } from './useApi';
import LabelChip from './LabelChip';

export default function LabelManager({ projectId, labels }: { projectId: number; labels: LabelRef[] }) {
  const { call, error, busy } = useApi();
  const [color, setColor] = useState<string>(LABEL_COLORS[5]);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await call(`/api/projects/${projectId}/labels`, 'POST', { name: new FormData(form).get('name'), color })) form.reset();
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">Nhãn ({labels.length})</h2>
      <div className="flex flex-wrap gap-2">
        {labels.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có nhãn nào.</p>}
        {labels.map((l) => (
          <span key={l.id} className="inline-flex items-center gap-1">
            <LabelChip label={l} />
            <button aria-label={`Xoá nhãn ${l.name}`} className="text-xs text-slate-400 hover:text-red-400" disabled={busy}
              onClick={() => confirm(`Xoá nhãn "${l.name}"? Nhãn sẽ được gỡ khỏi mọi công việc.`) && call(`/api/projects/${projectId}/labels?labelId=${l.id}`, 'DELETE')}>✕</button>
          </span>
        ))}
      </div>
      <form onSubmit={add} className="space-y-2">
        <div className="flex gap-2">
          <input name="name" className="input" placeholder="Tên nhãn (vd: Bug, Frontend)" required maxLength={40} />
          <button className="btn" disabled={busy}>Thêm</button>
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Màu nhãn">
          {LABEL_COLORS.map((c) => (
            <button type="button" key={c} role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full ring-offset-2 ring-offset-white dark:ring-offset-panel ${color === c ? 'ring-2 ring-slate-400' : ''}`}
              style={{ background: c }} />
          ))}
        </div>
      </form>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
