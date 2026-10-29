'use client';
import { STATUSES, type Status } from '@/lib/types';
import { useApi } from './useApi';

export default function StatusSelect({ taskId, status }: { taskId: number; status: Status }) {
  const { call, error, busy } = useApi();
  return (
    <div>
      <select className="input w-auto" defaultValue={status} disabled={busy}
        onChange={(e) => call(`/api/tasks/${taskId}`, 'PATCH', { status: e.target.value })}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
