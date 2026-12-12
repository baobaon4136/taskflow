'use client';
import { useApi } from './useApi';

export default function AttachmentDelete({ id, name }: { id: number; name: string }) {
  const { call, busy, error } = useApi();
  return (
    <>
      <button className="ml-3 text-xs text-red-400 hover:underline" disabled={busy}
        onClick={() => confirm(`Xoá tài liệu "${name}"?`) && call(`/api/attachments/${id}`, 'DELETE')}>
        Xoá
      </button>
      {error && <span className="ml-2 text-xs text-red-400">{error}</span>}
    </>
  );
}
