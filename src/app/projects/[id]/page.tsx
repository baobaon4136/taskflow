import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, getProject, isProjectPinned, listMembers } from '@/data/projects';
import { listTasks } from '@/data/tasks';
import { listLabels } from '@/data/labels';
import LabelManager from '@/components/LabelManager';
import { PRIORITIES, type Priority } from '@/lib/types';
import KanbanBoard from '@/components/KanbanBoard';
import TaskForm from '@/components/TaskForm';
import MemberPanel from '@/components/MemberPanel';
import DeleteProjectButton from '@/components/DeleteProjectButton';
import ArchiveButton from '@/components/ArchiveButton';
import PinButton from '@/components/PinButton';
import { isOverdue } from '@/lib/utils';
import { AvatarStack } from '@/components/Avatar';
import { ProjectCover } from '@/components/illustrations';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({
  params, searchParams,
}: { params: { id: string }; searchParams: { assignee?: string; priority?: string; label?: string; q?: string } }) {
  const user = await requireUser();
  const projectId = Number(params.id);
  if (!Number.isInteger(projectId)) notFound();

  const role = await getMemberRole(projectId, user.id);
  const project = role ? await getProject(projectId) : null;
  if (!role || !project) notFound();

  const assignee = Number(searchParams.assignee) || undefined;
  const priority = PRIORITIES.includes(searchParams.priority as Priority) ? (searchParams.priority as Priority) : undefined;

  const pinned = await isProjectPinned(projectId, user.id);
  const label = Number(searchParams.label) || undefined;
  const q = (searchParams.q ?? '').trim().slice(0, 100) || undefined;

  // SSR: lấy dữ liệu song song trên server, HTML trả về đã có sẵn bảng Kanban
  const [tasks, members, labels] = await Promise.all([
    listTasks(projectId, { assignee, priority, label, q }), listMembers(projectId), listLabels(projectId),
  ]);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl text-white shadow-lg">
        <ProjectCover seed={project.id} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
        <div className="relative flex flex-wrap items-end justify-between gap-4 p-6 pt-14 sm:pt-20">
          <div>
            <p className="text-sm text-white/80">{project.workspaceName}</p>
            <h1 className="text-2xl font-bold sm:text-3xl">{project.name}</h1>
            {project.description && <p className="mt-1 max-w-xl text-sm text-white/85">{project.description}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="pill">📋 {tasks.length} việc</span>
              <span className="pill">✅ {tasks.filter((t) => t.status === 'Done').length} xong</span>
              <span className={`pill ${tasks.some((t) => isOverdue(t.status, t.dueDate)) ? '!bg-rose-500/35 !ring-rose-200/40' : ''}`}>⚠ {tasks.filter((t) => isOverdue(t.status, t.dueDate)).length} trễ hạn</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <AvatarStack names={members.map((m) => m.fullName)} size={32} max={5} />
            <PinButton projectId={projectId} pinned={pinned} variant="pill" />
            <Link href={`/projects/${projectId}/stats`} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25">📊 Thống kê</Link>
            <Link href={`/projects/${projectId}/timeline`} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25">🗓 Lịch / Gantt</Link>
            <a href={`/api/projects/${projectId}/export`} className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25">⬇ Excel</a>
            <Link href={`/projects/${projectId}/report`} target="_blank" className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25">🖨 PDF</Link>
          </div>
        </div>
      </section>

      {project.isArchived && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-300">
          📦 Dự án này đã được lưu trữ và đang ở chế độ <b>chỉ đọc</b>.
        </div>
      )}

      <form method="get" className="card flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1"><label className="label">Tìm kiếm</label>
          <input name="q" defaultValue={q ?? ''} className="input" placeholder="Tiêu đề, mô tả, nhãn, việc con, bình luận…" /></div>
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
        <div><label className="label">Nhãn</label>
          <select name="label" defaultValue={label ?? ''} className="input">
            <option value="">Tất cả</option>
            {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select></div>
        <button className="btn">Lọc</button>
        {(assignee || priority || label || q) && <Link href={`/projects/${projectId}`} className="btn-ghost">Xoá lọc</Link>}
      </form>

      <KanbanBoard projectId={projectId} currentUserId={user.id} initialTasks={tasks} filtered={!!(assignee || priority || label || q)} readOnly={project.isArchived} />

      <div className="grid gap-6 lg:grid-cols-2">
        {role === 'Manager' && !project.isArchived && <TaskForm projectId={projectId} members={members} labels={labels} />}
        <div className="space-y-6">
          <MemberPanel projectId={projectId} members={members} canManage={role === 'Manager'} />
          {role === 'Manager' && !project.isArchived && <LabelManager projectId={projectId} labels={labels} />}
        </div>
      </div>

      {role === 'Manager' && (
        <div className="grid gap-6 md:grid-cols-2">
          <ArchiveButton projectId={projectId} archived={project.isArchived} />
          <DeleteProjectButton projectId={projectId} name={project.name} />
        </div>
      )}
    </div>
  );
}
