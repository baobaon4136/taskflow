import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, getProject } from '@/data/projects';
import { burndown, projectSummary, statusCounts, workload } from '@/data/stats';
import { STATUSES } from '@/lib/types';
import { BarList, LineChart } from '@/components/charts';
import { projectTimeByUser } from '@/data/time';

export const dynamic = 'force-dynamic';

const COLORS: Record<string, string> = { 'To Do': '#94a3b8', 'In Progress': '#60a5fa', 'In Review': '#fbbf24', Done: '#34d399' };

export default async function StatsPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const projectId = Number(params.id);
  if (!Number.isInteger(projectId)) notFound();
  if (!(await getMemberRole(projectId, user.id))) notFound();
  const project = await getProject(projectId);
  if (!project) notFound();

  // 4 truy vấn thống kê độc lập chạy song song
  const [summary, counts, load, bd, hours] = await Promise.all([
    projectSummary(projectId), statusCounts(projectId), workload(projectId), burndown(projectId), projectTimeByUser(projectId),
  ]);
  const byStatus = STATUSES.map((s) => ({ label: s, value: counts.find((c) => c.status === s)?.count ?? 0, color: COLORS[s] }));
  const pct = summary.total ? Math.round((summary.done / summary.total) * 100) : 0;
  const cards: [string, string, string?][] = [
    ['Tổng công việc', String(summary.total)],
    ['Hoàn thành', `${pct}%`],
    ['Trễ hạn', String(summary.overdue), summary.overdue > 0 ? 'text-red-400' : undefined],
    ['Hoàn thành đúng hạn', summary.onTimeRate === null ? '—' : `${summary.onTimeRate}%`],
    ['TB ngày hoàn thành', summary.avgDays === null ? '—' : String(summary.avgDays)],
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-teal-400 hover:underline">← Về bảng Kanban</Link>
        <h1 className="text-2xl font-bold">Thống kê: {project.name}</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {cards.map(([label, value, cls]) => (
          <div key={label} className="card text-center">
            <div className={`text-2xl font-bold ${cls ?? 'text-teal-400'}`}>{value}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <h2 className="mb-4 font-semibold">Công việc theo trạng thái</h2>
          <BarList items={byStatus} />
        </div>
        <div className="card lg:col-span-2">
          <h2 className="mb-1 font-semibold">Biểu đồ Burndown</h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Số công việc còn lại cuối mỗi ngày so với đường lý tưởng.</p>
          <LineChart labels={bd.days} series={[
            { name: 'Lý tưởng', values: bd.ideal, color: '#94a3b8', dashed: true },
            { name: 'Thực tế', values: bd.actual, color: '#818cf8' },
          ]} />
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4 font-semibold">⏱ Giờ công đã ghi nhận theo thành viên</h2>
        {hours.length === 0
          ? <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có thời gian nào được ghi nhận. Dùng nút “Bắt đầu bấm giờ” trong trang chi tiết công việc.</p>
          : <BarList items={hours.map((h) => ({ label: h.name + ' (giờ)', value: h.hours, color: '#2dd4bf' }))} />}
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">Khối lượng công việc theo thành viên</h2>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr><th className="p-2">Hạng</th><th className="p-2">Thành viên</th><th className="p-2">Đang làm</th><th className="p-2">Hoàn thành</th><th className="p-2">Trễ hạn</th><th className="p-2 w-1/3">Tỉ lệ hoàn thành</th></tr>
          </thead>
          <tbody>
            {load.map((m) => {
              const tot = m.open + m.done;
              return (
                <tr key={m.name} className="border-t border-slate-200 dark:border-slate-600/50">
                  <td className="p-2">{m.doneRank === 1 && m.done > 0 ? '🏆' : m.doneRank}</td>
                  <td className="p-2">{m.name}</td>
                  <td className="p-2">{m.open}</td>
                  <td className="p-2">{m.done}</td>
                  <td className={`p-2 ${m.overdue > 0 ? 'font-semibold text-red-400' : ''}`}>{m.overdue}</td>
                  <td className="p-2">
                    <div className="h-2 rounded bg-slate-200 dark:bg-slate-700">
                      <div className="h-2 rounded bg-emerald-500" style={{ width: `${tot ? (m.done / tot) * 100 : 0}%` }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
