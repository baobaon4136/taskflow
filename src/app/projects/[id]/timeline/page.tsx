import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, getProject } from '@/data/projects';
import { listTasks } from '@/data/tasks';
import { todayStr, isOverdue } from '@/lib/utils';
import { addDays, daysInMonth, diffDays, isYm, monthStart, shiftMonth, weekday } from '@/lib/dates';
import type { Status, Task } from '@/lib/types';

export const dynamic = 'force-dynamic';

const CHIP: Record<Status, string> = {
  'To Do': 'bg-slate-500/20 text-slate-300', 'In Progress': 'bg-blue-500/20 text-blue-300',
  'In Review': 'bg-amber-500/20 text-amber-300', Done: 'bg-emerald-500/20 text-emerald-300 line-through opacity-80',
};
const BAR: Record<Status, string> = { 'To Do': 'bg-slate-400', 'In Progress': 'bg-blue-500', 'In Review': 'bg-amber-500', Done: 'bg-emerald-500' };
const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default async function TimelinePage({ params, searchParams }: { params: { id: string }; searchParams: { view?: string; month?: string } }) {
  const user = await requireUser();
  const pid = Number(params.id);
  if (!Number.isInteger(pid) || !(await getMemberRole(pid, user.id))) notFound();
  const project = await getProject(pid);
  if (!project) notFound();

  const view = searchParams.view === 'gantt' ? 'gantt' : 'calendar';
  const today = todayStr();
  const tasks = await listTasks(pid);
  const tab = (v: string, label: string) => (
    <Link href={`/projects/${pid}/timeline?view=${v}`} aria-current={view === v ? 'page' : undefined}
      className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${view === v ? 'bg-teal-600 text-white' : 'hover:bg-slate-200/70 dark:hover:bg-slate-700/60'}`}>{label}</Link>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/projects/${pid}`} className="text-sm text-teal-400 hover:underline">← Về bảng Kanban</Link>
          <h1 className="text-2xl font-bold">Lịch và Gantt: {project.name}</h1>
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-300 p-1 dark:border-slate-600">{tab('calendar', '🗓 Lịch')}{tab('gantt', '📊 Gantt')}</div>
      </div>
      {view === 'calendar' ? <Calendar pid={pid} tasks={tasks} month={isYm(searchParams.month) ? searchParams.month : today.slice(0, 7)} today={today} />
        : <Gantt tasks={tasks} today={today} />}
    </div>
  );
}

/* ---------------- Lịch tháng: task hiện ở ngày hạn chót ---------------- */
function Calendar({ pid, tasks, month, today }: { pid: number; tasks: Task[]; month: string; today: string }) {
  const first = monthStart(month);
  const lead = weekday(first);
  const total = daysInMonth(month);
  const cells = Math.ceil((lead + total) / 7) * 7;
  const noDue = tasks.filter((t) => !t.dueDate).length;
  const nav = (n: number) => `/projects/${pid}/timeline?view=calendar&month=${shiftMonth(month, n)}`;
  const [y, m] = month.split('-');

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <Link href={nav(-1)} className="btn-ghost">← Tháng trước</Link>
        <div className="text-center">
          <h2 className="text-lg font-semibold">Tháng {Number(m)} / {y}</h2>
          {month !== today.slice(0, 7) && <Link href={`/projects/${pid}/timeline?view=calendar`} className="text-xs text-teal-400 hover:underline">Về tháng hiện tại</Link>}
        </div>
        <Link href={nav(1)} className="btn-ghost">Tháng sau →</Link>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-[44rem] grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-300 bg-slate-300 dark:border-slate-600 dark:bg-slate-600">
          {WEEK.map((w) => <div key={w} className="bg-slate-100 py-1.5 text-center text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{w}</div>)}
          {Array.from({ length: cells }, (_, i) => {
            const dayNum = i - lead + 1;
            if (dayNum < 1 || dayNum > total) return <div key={i} className="min-h-[6.5rem] bg-slate-50/60 dark:bg-slate-900/30" />;
            const date = `${month}-${String(dayNum).padStart(2, '0')}`;
            const day = tasks.filter((t) => t.dueDate === date);
            const isToday = date === today;
            return (
              <div key={i} className={`min-h-[6.5rem] bg-white p-1.5 dark:bg-panel ${i % 7 >= 5 ? 'bg-slate-50 dark:bg-slate-800/70' : ''}`}>
                <div className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${isToday ? 'bg-teal-600 text-white' : 'text-slate-500 dark:text-slate-400'}`}>{dayNum}</div>
                <div className="space-y-1">
                  {day.slice(0, 3).map((t) => (
                    <Link key={t.id} href={`/tasks/${t.id}`} title={`${t.title} (${t.status})`}
                      className={`block truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${isOverdue(t.status, t.dueDate) ? 'bg-red-500/25 text-red-300' : CHIP[t.status]}`}>
                      {t.blockedCount > 0 && '🔒 '}{t.title}
                    </Link>
                  ))}
                  {day.length > 3 && <p className="px-1 text-[11px] text-slate-500">+{day.length - 3} việc khác</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Mỗi công việc hiện ở ngày hạn chót. Màu theo trạng thái; đỏ là trễ hạn; 🔒 là đang chờ công việc khác.
        {noDue > 0 && ` Có ${noDue} công việc chưa đặt hạn nên không hiện trên lịch.`}
      </p>
    </div>
  );
}

/* ---------------- Gantt: thanh ngang từ ngày bắt đầu đến hạn chót ---------------- */
function Gantt({ tasks, today }: { tasks: Task[]; today: string }) {
  const dated = tasks.filter((t) => t.startDate || t.dueDate)
    .map((t) => ({ t, s: (t.startDate ?? t.dueDate) as string, e: (t.dueDate ?? t.startDate) as string }))
    .sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : a.t.id - b.t.id));
  const undated = tasks.filter((t) => !t.startDate && !t.dueDate);

  if (dated.length === 0) {
    return <div className="card py-10 text-center text-slate-500 dark:text-slate-400">Chưa có công việc nào có ngày bắt đầu hoặc hạn chót để vẽ Gantt.</div>;
  }
  let from = dated.reduce((m, x) => (x.s < m ? x.s : m), dated[0].s);
  let to = dated.reduce((m, x) => (x.e > m ? x.e : m), dated[0].e);
  if (today < from) from = today;
  if (today > to) to = today;
  from = addDays(from, -1); to = addDays(to, 2);
  if (diffDays(from, to) > 90) to = addDays(from, 90);
  if (diffDays(from, to) < 14) to = addDays(from, 14);
  const n = diffDays(from, to) + 1;
  const days = Array.from({ length: n }, (_, i) => addDays(from, i));
  const colW = 100 / n;
  const idx = (d: string) => Math.max(0, Math.min(n - 1, diffDays(from, d)));
  const grid = { backgroundImage: 'linear-gradient(to right, transparent calc(100% - 1px), rgba(148,163,184,0.18) 1px)', backgroundSize: `${colW}% 100%` } as const;
  const todayIdx = diffDays(from, today);

  return (
    <div className="card space-y-3">
      <div className="overflow-x-auto">
        <div style={{ minWidth: 240 + n * 30 }}>
          <div className="grid grid-cols-[240px_1fr]">
            <div className="py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Công việc</div>
            <div className="relative flex" style={{ height: 34 }}>
              {days.map((d, i) => {
                const wk = weekday(d) >= 5;
                return (
                  <div key={d} style={{ width: `${colW}%` }} className={`flex flex-col items-center justify-end text-[10px] leading-tight ${wk ? 'bg-slate-100/70 dark:bg-slate-800/60' : ''} ${d === today ? 'font-bold text-teal-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {(i === 0 || d.endsWith('-01')) && <span className="font-semibold">T{Number(d.slice(5, 7))}</span>}
                    <span>{d.slice(8)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {dated.map(({ t, s, e }) => {
            const left = idx(s) * colW;
            const width = Math.max(colW, (idx(e) - idx(s) + 1) * colW);
            const late = isOverdue(t.status, t.dueDate);
            const pct = t.subtaskTotal > 0 ? (t.subtaskDone / t.subtaskTotal) * 100 : t.status === 'Done' ? 100 : 0;
            return (
              <div key={t.id} className="grid grid-cols-[240px_1fr] border-t border-slate-200 dark:border-slate-600/40">
                <Link href={`/tasks/${t.id}`} className="flex min-w-0 items-center gap-2 py-2 pr-2 text-sm hover:text-teal-400" title={t.title}>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${BAR[t.status]}`} />
                  <span className="truncate">{t.blockedCount > 0 && '🔒 '}{t.title}</span>
                </Link>
                <div className="relative" style={{ height: 38, ...grid }}>
                  <div className={`absolute top-2 flex h-[22px] items-center overflow-hidden rounded-md text-[10px] font-semibold text-white shadow ${late ? 'bg-red-500' : BAR[t.status]}`}
                    style={{ left: `${left}%`, width: `${width}%` }} title={`${s} → ${e}`}>
                    <span className="absolute inset-y-0 left-0 bg-black/25" style={{ width: `${pct}%` }} />
                    <span className="relative truncate px-1.5">{s === e ? s.slice(5) : `${s.slice(5)} → ${e.slice(5)}`}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {todayIdx >= 0 && todayIdx < n && (
            <div className="pointer-events-none relative" style={{ height: 0 }}>
              <div className="absolute w-px bg-teal-400/80" style={{ left: `calc(240px + (100% - 240px) * ${(todayIdx + 0.5) / n})`, top: -(dated.length * 39 + 34), height: dated.length * 39 + 34 }} />
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Thanh kéo từ ngày bắt đầu đến hạn chót; phần tối là tiến độ (theo việc con, hoặc đầy khi đã Done); thanh đỏ là trễ hạn; đường xanh dọc là hôm nay; 🔒 là đang chờ công việc khác.
        {undated.length > 0 && ` ${undated.length} công việc chưa có ngày nên không hiện.`}
      </p>
    </div>
  );
}
