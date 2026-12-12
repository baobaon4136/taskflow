'use client';
import { useApi } from './useApi';

export default function ArchiveButton({ projectId, archived }: { projectId: number; archived: boolean }) {
  const { call, busy, error } = useApi();
  return (
    <div className="card">
      <h2 className="font-semibold">{archived ? 'Dự án đã lưu trữ' : 'Lưu trữ dự án'}</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {archived ? 'Dự án đang ở chế độ chỉ đọc. Khôi phục để tiếp tục chỉnh sửa.'
          : 'Dự án đã xong có thể lưu trữ: ẩn khỏi danh sách chính, chuyển thành chỉ đọc và vẫn khôi phục được. An toàn hơn việc xoá.'}
      </p>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      <button className="btn-ghost mt-3" disabled={busy}
        onClick={() => (archived || confirm('Lưu trữ dự án này? Mọi người chỉ còn xem được, không chỉnh sửa.')) && call(`/api/projects/${projectId}`, 'PATCH', { archived: !archived })}>
        {archived ? '↩ Khôi phục dự án' : '📦 Lưu trữ dự án'}
      </button>
    </div>
  );
}
