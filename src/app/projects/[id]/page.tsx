import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, getProject, listMembers } from '@/data/projects';
import { listTasks } from '@/data/tasks';
import { PRIORITIES, type Priority } from '@/lib/types';
import KanbanBoard from '@/components/KanbanBoard';
import TaskForm from '@/components/TaskForm';
import MemberPanel from '@/components/MemberPanel';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({
  params, searchParams,
}: { params: { id: string }; searchParams: { assignee?: string; priority?: string } }) {
  const user = await requireUser();
  const projectId = Number(params.id);
  if (!Number.isInteger(projectId)) notFound();

  const role = await getMemberRole(projectId, user.id);
  const project = role ? await getProject(projectId) : null;
  if (!role || !project) notFound();

  const assignee = Number(searchParams.assignee) || undefined;
  const priority = PRIORITIES.includes(searchParams.priority as Priority) ? (searchParams.priority as Priority) : undefined;

  // SSR: lấy dữ liệu song song trên server, HTML trả về đã có sẵn bảng Kanban
  const [tasks, members] = await Promise.all([listTasks(projectId, { assignee, priority }), listMembers(projectId)]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{project.workspaceName}</p>
        <h1 className="text-2xl font-bold">{project.name}</h1>
        {project.description && <p className="text-sm text-slate-600 dark:text-slate-300">{project.description}</p>}
      </div>

      <form method="get" className="card flex flex-wrap items-end gap-3">
        <div><label className="label">Người thực hiện</label>
          <select name="assignee" defaultValue={assignee ?? ''} className="input">
            <option value="">Tất cả</option>
            {members.map((m) => <option key={m.userId} value={m.userId}>{m.fullName}</option>)}
          </select></div>
        <div><label className="label">Mức ưu tiên</label>
          <select name="priority" defaultValue={priority ?? ''} className="input">
            <option value="">Tất cả</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select></div>
        <button className="btn">Lọc</button>
        {(assignee || priority) && <Link href={`/projects/${projectId}`} className="btn-ghost">Xoá lọc</Link>}
      </form>

      <KanbanBoard initialTasks={tasks} />

      <div className="grid gap-6 lg:grid-cols-2">
        {role === 'Manager' && <TaskForm projectId={projectId} members={members} />}
        <MemberPanel projectId={projectId} members={members} canManage={role === 'Manager'} />
      </div>
    </div>
  );
}
