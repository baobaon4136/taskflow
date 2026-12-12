import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, listMembers } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { listComments, listAttachments } from '@/data/comments';
import { listActivity } from '@/data/activity';
import { listLabels } from '@/data/labels';
import { listSubtasks } from '@/data/subtasks';
import LabelChip from '@/components/LabelChip';
import SubtaskList from '@/components/SubtaskList';
import TimeTracker from '@/components/TimeTracker';
import { timeSummary } from '@/data/time';
import { getProject } from '@/data/projects';
import { PRIORITY_STYLE, isOverdue } from '@/lib/utils';
import TaskForm from '@/components/TaskForm';
import StatusSelect from '@/components/StatusSelect';
import CommentForm from '@/components/CommentForm';
import AttachmentUpload from '@/components/AttachmentUpload';
import AttachmentDelete from '@/components/AttachmentDelete';
import Avatar from '@/components/Avatar';
import CommentItem from '@/components/CommentItem';
import CloneButton from '@/components/CloneButton';
import DependencyPanel from '@/components/DependencyPanel';
import { listBlockedBy, listBlocking } from '@/data/dependencies';
import { listTasks } from '@/data/tasks';

export const dynamic = 'force-dynamic';

export default async function TaskPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const task = await getTask(Number(params.id));
  if (!task) notFound();
  const role = await getMemberRole(task.projectId, user.id);
  if (!role) notFound();

  const [comments, activity, files, members, labels, subtasks, time, project, blockedBy, blocking, allTasks] = await Promise.all([
    listComments(task.id), listActivity(task.id), listAttachments(task.id), listMembers(task.projectId),
    listLabels(task.projectId), listSubtasks(task.id), timeSummary(task.id, user.id), getProject(task.projectId),
    listBlockedBy(task.id), listBlocking(task.id), listTasks(task.projectId),
  ]);
  const depIds = new Set(blockedBy.map((d) => d.id));
  const candidates = allTasks.filter((t) => t.id !== task.id && !depIds.has(t.id)).map((t) => ({ id: t.id, title: t.title }));
  const memberNames = members.map((m) => m.fullName);
  const late = isOverdue(task.status, task.dueDate);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Link href={`/projects/${task.projectId}`} className="text-sm text-teal-400 hover:underline">← Về bảng Kanban</Link>
        <div className={`card space-y-3 ${late ? 'border-red-500' : ''}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">{task.title}</h1>
            <span className={`badge ${PRIORITY_STYLE[task.priority]}`}>{task.priority}</span>
            {late && <span className="badge bg-red-500/20 text-red-400">Trễ hạn</span>}
            {task.labels.map((l) => <LabelChip key={l.id} label={l} />)}
            {task.blockedCount > 0 && <span className="badge bg-amber-500/15 text-amber-400">🔒 Đang chờ {task.blockedCount} việc</span>}
            {role === 'Manager' && !project?.isArchived && <span className="ml-auto"><CloneButton taskId={task.id} /></span>}
          </div>
          <p className="whitespace-pre-wrap text-sm">{task.description || 'Chưa có mô tả.'}</p>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div><dt className="label">Bắt đầu</dt><dd>{task.startDate ?? '—'}</dd></div>
            <div><dt className="label">Deadline</dt><dd className={late ? 'font-semibold text-red-400' : ''}>{task.dueDate ?? '—'}</dd></div>
            <div className="col-span-2"><dt className="label">Người thực hiện</dt><dd>{task.assigneeNames
              ? <div className="flex flex-wrap gap-2">{task.assigneeNames.split(', ').map((n) => (
                  <span key={n} className="flex items-center gap-1.5 rounded-full bg-slate-200 py-0.5 pl-0.5 pr-3 dark:bg-slate-700"><Avatar name={n} size={24} />{n}</span>))}</div>
              : 'Chưa phân công'}</dd></div>
          </dl>
          <div><span className="label">Trạng thái</span><StatusSelect taskId={task.id} status={task.status} /></div>
        </div>

        {project?.isArchived && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-300">📦 Dự án đã lưu trữ, công việc này chỉ đọc.</div>
        )}

        <div className="card"><SubtaskList taskId={task.id} items={subtasks} /></div>

        <div className="card">
          <DependencyPanel taskId={task.id} blockedBy={blockedBy} blocking={blocking} candidates={candidates} canEdit={role === 'Manager' && !project?.isArchived} />
        </div>

        <div className="card">
          <TimeTracker taskId={task.id} totalSeconds={time.totalSeconds} perUser={time.perUser}
            running={time.myRunning} elsewhere={time.runningElsewhere} disabled={project?.isArchived} />
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Bình luận ({comments.length})</h2>
          {comments.map((c) => <CommentItem key={c.id} c={c} mine={c.userId === user.id} locked={project?.isArchived} memberNames={memberNames} />)}
          <CommentForm taskId={task.id} members={memberNames} />
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Tài liệu đính kèm ({files.length})</h2>
          <ul className="space-y-1 text-sm">
            {files.map((f) => (
              <li key={f.id}>
                <a className="text-teal-400 hover:underline" href={`/api/attachments/${f.id}`}>{f.fileName}</a>
                <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{(f.sizeBytes / 1024).toFixed(1)} KB · {f.uploader}</span>
                {(role === 'Manager' || f.userId === user.id) && <AttachmentDelete id={f.id} name={f.fileName} />}
              </li>
            ))}
          </ul>
          <AttachmentUpload taskId={task.id} />
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        {role === 'Manager' && <TaskForm projectId={task.projectId} members={members} labels={labels} task={task} />}
        <div className="card">
          <h2 className="mb-3 font-semibold">Lịch sử hoạt động</h2>
          <ol className="space-y-3 border-l border-slate-300 pl-4 text-sm dark:border-slate-600">
            {activity.map((a) => (
              <li key={a.id}>
                <p className="flex items-start gap-2"><Avatar name={a.fullName} size={22} /><span><b>{a.fullName}</b> {a.detail}</span></p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{a.createdAt}</p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
