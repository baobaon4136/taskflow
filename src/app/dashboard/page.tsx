import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { listProjectsForUser, listWorkspacesOwned } from '@/data/projects';
import CreateProjectForm from '@/components/CreateProjectForm';
import CreateWorkspaceForm from '@/components/CreateWorkspaceForm';
import { AvatarStack } from '@/components/Avatar';
import { EmptyProjects, GoalArt, ProjectCover } from '@/components/illustrations';
import Ring from '@/components/Ring';
import PinButton from '@/components/PinButton';

export const dynamic = 'force-dynamic';

export default async function Dashboard({ searchParams }: { searchParams: { archived?: string } }) {
  const user = await requireUser();
  const showArchived = searchParams.archived === '1';
  const [projects, workspaces] = await Promise.all([listProjectsForUser(user.id, showArchived), listWorkspacesOwned(user.id)]);

  const givenName = user.fullName.trim().split(/\s+/).pop();
  const overdue = projects.reduce((s, p) => s + p.overdueTasks, 0);
  const totalTasks = projects.reduce((s, p) => s + p.totalTasks, 0);
  const doneTasks = projects.reduce((s, p) => s + p.doneTasks, 0);
  const overallPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const card = (p: (typeof projects)[number]) => {
    const pct = p.totalTasks ? Math.round((p.doneTasks / p.totalTasks) * 100) : 0;
    return (
      <div key={p.id} className="card-hover relative rounded-2xl">
        <Link href={`/projects/${p.id}`} className="card group block overflow-hidden p-0 hover:border-teal-500">
          <ProjectCover seed={p.id} className="h-24 w-full" />
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold group-hover:text-teal-400">{p.name}</h3>
              <span className="badge shrink-0 bg-teal-500/15 text-teal-400">{p.role === 'Manager' ? 'Quản lý' : 'Thành viên'}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{p.workspaceName}</p>
            {p.description && <p className="mt-2 line-clamp-2 text-sm">{p.description}</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <AvatarStack names={(p.memberNames ?? '').split(', ').filter(Boolean)} size={26} />
              <span className="text-right">
                {p.doneTasks}/{p.totalTasks} hoàn thành
                {p.overdueTasks > 0 && <b className="block text-red-400">{p.overdueTasks} trễ hạn</b>}
              </span>
            </div>
          </div>
        </Link>
        <div className="absolute right-2 top-2 z-10"><PinButton projectId={p.id} pinned={p.isPinned} /></div>
      </div>
    );
  };
  const pinned = projects.filter((p) => p.isPinned);
  const rest = projects.filter((p) => !p.isPinned);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-900 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <GoalArt className="pointer-events-none absolute bottom-0 right-0 hidden h-full max-h-48 w-auto opacity-95 sm:block" />
        <h1 className="text-2xl font-bold sm:text-3xl">Xin chào, {givenName}</h1>
        <p className="mt-2 max-w-md text-teal-50/90">
          {projects.length === 0
            ? 'Hãy tạo workspace và dự án đầu tiên để bắt đầu.'
            : <>Bạn tham gia {projects.length} dự án. {overdue > 0 ? <b className="text-rose-200">{overdue} công việc đang trễ hạn cần xử lý.</b> : 'Mọi công việc đều đúng hạn.'}</>}
        </p>
        {projects.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Ring percent={overallPct} size={58} />
            <span className="pill">📁 {projects.length} dự án</span>
            <span className="pill">✅ {doneTasks}/{totalTasks} việc xong</span>
            <span className={`pill ${overdue > 0 ? '!bg-rose-500/30 !ring-rose-300/40' : ''}`}>⚠ {overdue} trễ hạn</span>
          </div>
        )}
      </section>
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{showArchived ? 'Dự án đã lưu trữ' : 'Dự án của tôi'}</h2>
          <Link href={showArchived ? '/dashboard' : '/dashboard?archived=1'} className="btn-ghost">{showArchived ? '← Dự án đang làm' : '📦 Đã lưu trữ'}</Link>
        </div>
        {projects.length === 0 && (
          <div className="card flex flex-col items-center gap-2 py-8 text-center">
            <EmptyProjects className="w-44" />
            <p className="font-medium">{showArchived ? 'Chưa có dự án nào được lưu trữ' : 'Chưa có dự án nào'}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Tạo workspace ở cột bên phải, rồi tạo dự án trong đó.</p>
          </div>
        )}
        {pinned.length > 0 && (
          <>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-400">★ Đã ghim</h3>
            <div className="mb-6 grid gap-4 sm:grid-cols-2">{pinned.map(card)}</div>
            {rest.length > 0 && <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Các dự án khác</h3>}
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {rest.map(card)}
        </div>
      </section>
      <aside className="space-y-4">
        <CreateWorkspaceForm />
        <CreateProjectForm workspaces={workspaces} />
      </aside>
    </div>
    </div>
  );
}
