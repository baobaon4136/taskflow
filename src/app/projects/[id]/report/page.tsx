import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, getProject } from '@/data/projects';
import { listTasks } from '@/data/tasks';
import { projectSummary, statusCounts, workload } from '@/data/stats';
import { audit } from '@/lib/audit';
import { isOverdue } from '@/lib/utils';
import { STATUSES } from '@/lib/types';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

/** Trang báo cáo dạng "tờ giấy" trắng: bấm In → chọn "Lưu thành PDF". Chữ Việt luôn đúng vì do trình duyệt vẽ. */
export default async function ReportPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const pid = Number(params.id);
  if (!Number.isInteger(pid) || !(await getMemberRole(pid, user.id))) notFound();
  const project = await getProject(pid);
  if (!project) notFound();

  const [tasks, summary, counts, load] = await Promise.all([listTasks(pid), projectSummary(pid), statusCounts(pid), workload(pid)]);
  await audit(user.id, 'export', `Mở báo cáo PDF dự án "${project.name}" (#${pid})`);
  const th = 'border border-slate-300 bg-slate-100 px-2 py-1 text-left font-semibold';
  const td = 'border border-slate-300 px-2 py-1 align-top';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/projects/${pid}`} className="text-sm text-teal-400 hover:underline">← Về dự án</Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-4xl rounded-xl bg-white p-8 text-sm text-slate-900 shadow print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <header className="mb-4 border-b-2 border-teal-700 pb-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Báo cáo dự án · {project.workspaceName}</p>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          {project.description && <p className="text-slate-600">{project.description}</p>}
          <p className="mt-1 text-xs text-slate-500">Xuất lúc {new Date().toLocaleString('vi-VN')} bởi {user.fullName}</p>
        </header>

        <h2 className="mb-2 mt-4 text-base font-bold">1. Tổng quan</h2>
        <table className="w-full border-collapse"><tbody>
          {[['Tổng công việc', summary.total], ['Đã hoàn thành', summary.done], ['Trễ hạn', summary.overdue],
            ['Hoàn thành đúng hạn', summary.onTimeRate === null ? '—' : `${summary.onTimeRate}%`],
            ['Số ngày hoàn thành trung bình', summary.avgDays ?? '—']].map(([k, v]) => (
            <tr key={k as string}><td className={td + ' w-1/2 font-medium'}>{k}</td><td className={td}>{v}</td></tr>
          ))}
          {STATUSES.map((s) => <tr key={s}><td className={td}>Số task “{s}”</td><td className={td}>{counts.find((c) => c.status === s)?.count ?? 0}</td></tr>)}
        </tbody></table>

        <h2 className="mb-2 mt-6 text-base font-bold">2. Danh sách công việc</h2>
        <table className="w-full border-collapse">
          <thead><tr><th className={th}>#</th><th className={th}>Tiêu đề</th><th className={th}>Trạng thái</th><th className={th}>Ưu tiên</th><th className={th}>Người thực hiện</th><th className={th}>Hạn</th></tr></thead>
          <tbody>
            {tasks.map((t, i) => {
              const late = isOverdue(t.status, t.dueDate);
              return (
                <tr key={t.id} className={late ? 'text-red-700' : ''}>
                  <td className={td}>{i + 1}</td>
                  <td className={td}>{t.title}{t.labels.length > 0 && <span className="block text-xs text-slate-500">{t.labels.map((l) => l.name).join(', ')}</span>}</td>
                  <td className={td}>{t.status}</td><td className={td}>{t.priority}</td>
                  <td className={td}>{t.assigneeNames ?? '—'}</td>
                  <td className={td}>{t.dueDate ?? '—'}{late && ' (trễ)'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <h2 className="mb-2 mt-6 text-base font-bold">3. Khối lượng theo thành viên</h2>
        <table className="w-full border-collapse">
          <thead><tr><th className={th}>Hạng</th><th className={th}>Thành viên</th><th className={th}>Đang làm</th><th className={th}>Hoàn thành</th><th className={th}>Trễ hạn</th></tr></thead>
          <tbody>{load.map((m) => <tr key={m.name}><td className={td}>{m.doneRank}</td><td className={td}>{m.name}</td><td className={td}>{m.open}</td><td className={td}>{m.done}</td><td className={td}>{m.overdue}</td></tr>)}</tbody>
        </table>
      </article>
    </div>
  );
}
