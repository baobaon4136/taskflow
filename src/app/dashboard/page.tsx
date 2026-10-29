import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { listProjectsForUser, listWorkspacesOwned } from '@/data/projects';
import CreateProjectForm from '@/components/CreateProjectForm';
import CreateWorkspaceForm from '@/components/CreateWorkspaceForm';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const user = await requireUser();
  const [projects, workspaces] = await Promise.all([listProjectsForUser(user.id), listWorkspacesOwned(user.id)]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="lg:col-span-2">
        <h1 className="mb-4 text-2xl font-bold">Dự án của tôi</h1>
        {projects.length === 0 && <p className="text-slate-500 dark:text-slate-400">Bạn chưa tham gia dự án nào.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => {
            const pct = p.totalTasks ? Math.round((p.doneTasks / p.totalTasks) * 100) : 0;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="card block hover:border-indigo-500">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{p.name}</h3>
                  <span className="badge bg-indigo-500/15 text-indigo-400">{p.role === 'Manager' ? 'Quản lý' : 'Thành viên'}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{p.workspaceName}</p>
                {p.description && <p className="mt-2 line-clamp-2 text-sm">{p.description}</p>}
                <div className="mt-3 h-2 overflow-hidden rounded bg-slate-200 dark:bg-slate-700">
                  <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs">
                  <span>{p.doneTasks}/{p.totalTasks} hoàn thành</span>
                  {p.overdueTasks > 0 && <span className="font-medium text-red-400">{p.overdueTasks} trễ hạn</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <aside className="space-y-4">
        <CreateWorkspaceForm />
        <CreateProjectForm workspaces={workspaces} />
      </aside>
    </div>
  );
}
