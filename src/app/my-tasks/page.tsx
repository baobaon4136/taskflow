import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { listMyTasks } from '@/data/tasks';
import { PRIORITY_STYLE, todayStr } from '@/lib/utils';
import LabelChip from '@/components/LabelChip';
import StatusSelect from '@/components/StatusSelect';

export const dynamic = 'force-dynamic';

const addDays = (s: string, n: number) => {
  const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export default async function MyTasks({ searchParams }: { searchParams: { done?: string } }) {
  const user = await requireUser();
  const showDone = searchParams.done === '1';
  const all = await listMyTasks(user.id, showDone);
  const today = todayStr();
  const week = addDays(today, 7);

  const open = all.filter((t) => t.status !== 'Done');
  const groups: { title: string; tone: string; items: typeof all }[] = [
    { title: '⚠ Trễ hạn', tone: 'text-red-400', items: open.filter((t) => t.dueDate && t.dueDate < today) },
    { title: '📌 Hôm nay', tone: 'text-amber-400', items: open.filter((t) => t.dueDate === today) },
    { title: '🗓 7 ngày tới', tone: 'text-teal-400', items: open.filter((t) => t.dueDate && t.dueDate > today && t.dueDate <= week) },
    { title: '📅 Sau này', tone: '', items: open.filter((t) => t.dueDate && t.dueDate > week) },
    { title: '∅ Chưa đặt hạn', tone: 'text-slate-400', items: open.filter((t) => !t.dueDate) },
  ];
  const done = all.filter((t) => t.status === 'Done').slice(0, 20);

  const Row = ({ t }: { t: (typeof all)[number] }) => (
    <li className="card flex flex-wrap items-center justify-between gap-3 p-3">
      <div className="min-w-0 flex-1">
        <Link href={`/tasks/${t.id}`} className="font-medium hover:text-teal-400">{t.title}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link href={`/projects/${t.projectId}`} className="hover:underline">📁 {t.projectName}</Link>
          <span className={`badge ${PRIORITY_STYLE[t.priority]}`}>{t.priority}</span>
          {t.dueDate && <span>📅 {t.dueDate}</span>}
          {t.subtaskTotal > 0 && <span>☑ {t.subtaskDone}/{t.subtaskTotal}</span>}
          {t.labels.map((l) => <LabelChip key={l.id} label={l} />)}
        </div>
      </div>
      <StatusSelect taskId={t.id} status={t.status} />
    </li>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Việc của tôi</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Mọi công việc được giao cho bạn, ở tất cả dự án đang làm. Đổi trạng thái ngay tại đây.</p>
        </div>
        <Link href={showDone ? '/my-tasks' : '/my-tasks?done=1'} className="btn-ghost">{showDone ? 'Ẩn việc đã xong' : 'Hiện việc đã xong'}</Link>
      </div>

      {open.length === 0 && (
        <div className="card py-10 text-center">
          <p className="text-lg font-medium">🎉 Không còn việc nào đang chờ bạn</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Khi được giao việc mới, chúng sẽ hiện ở đây.</p>
        </div>
      )}

      {groups.filter((g) => g.items.length > 0).map((g) => (
        <section key={g.title}>
          <h2 className={`mb-2 font-semibold ${g.tone}`}>{g.title} <span className="text-sm font-normal text-slate-500">({g.items.length})</span></h2>
          <ul className="space-y-2">{g.items.map((t) => <Row key={t.id} t={t} />)}</ul>
        </section>
      ))}

      {showDone && done.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold text-emerald-400">✅ Đã hoàn thành gần đây <span className="text-sm font-normal text-slate-500">({done.length})</span></h2>
          <ul className="space-y-2">{done.map((t) => <Row key={t.id} t={t} />)}</ul>
        </section>
      )}
    </div>
  );
}
