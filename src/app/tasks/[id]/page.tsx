import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { getMemberRole, listMembers } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { listComments, listAttachments } from '@/data/comments';
import { listActivity } from '@/data/activity';
import { PRIORITY_STYLE, isOverdue } from '@/lib/utils';
import TaskForm from '@/components/TaskForm';
import StatusSelect from '@/components/StatusSelect';
import CommentForm from '@/components/CommentForm';
import AttachmentUpload from '@/components/AttachmentUpload';

export const dynamic = 'force-dynamic';

export default async function TaskPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const task = await getTask(Number(params.id));
  if (!task) notFound();
  const role = await getMemberRole(task.projectId, user.id);
  if (!role) notFound();

  const [comments, activity, files, members] = await Promise.all([
    listComments(task.id), listActivity(task.id), listAttachments(task.id), listMembers(task.projectId),
  ]);
  const late = isOverdue(task.status, task.dueDate);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Link href={`/projects/${task.projectId}`} className="text-sm text-indigo-400 hover:underline">← Về bảng Kanban</Link>
        <div className={`card space-y-3 ${late ? 'border-red-500' : ''}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold">{task.title}</h1>
            <span className={`badge ${PRIORITY_STYLE[task.priority]}`}>{task.priority}</span>
            {late && <span className="badge bg-red-500/20 text-red-400">Trễ hạn</span>}
          </div>
          <p className="whitespace-pre-wrap text-sm">{task.description || 'Chưa có mô tả.'}</p>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div><dt className="label">Bắt đầu</dt><dd>{task.startDate ?? '—'}</dd></div>
            <div><dt className="label">Deadline</dt><dd className={late ? 'font-semibold text-red-400' : ''}>{task.dueDate ?? '—'}</dd></div>
            <div className="col-span-2"><dt className="label">Người thực hiện</dt><dd>{task.assigneeNames ?? 'Chưa phân công'}</dd></div>
          </dl>
          <div><span className="label">Trạng thái</span><StatusSelect taskId={task.id} status={task.status} /></div>
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Bình luận ({comments.length})</h2>
          {comments.map((c) => (
            <div key={c.id} className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-surface">
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400"><b>{c.fullName}</b><span>{c.createdAt}</span></div>
              <p className="whitespace-pre-wrap">{c.content}</p>
            </div>
          ))}
          <CommentForm taskId={task.id} />
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Tài liệu đính kèm ({files.length})</h2>
          <ul className="space-y-1 text-sm">
            {files.map((f) => (
              <li key={f.id}>
                <a className="text-indigo-400 hover:underline" href={`/api/attachments/${f.id}`}>{f.fileName}</a>
                <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{(f.sizeBytes / 1024).toFixed(1)} KB · {f.uploader}</span>
              </li>
            ))}
          </ul>
          <AttachmentUpload taskId={task.id} />
        </div>
      </div>

      <aside className="space-y-6">
        {role === 'Manager' && <TaskForm projectId={task.projectId} members={members} task={task} />}
        <div className="card">
          <h2 className="mb-3 font-semibold">Lịch sử hoạt động</h2>
          <ol className="space-y-3 border-l border-slate-300 pl-4 text-sm dark:border-slate-600">
            {activity.map((a) => (
              <li key={a.id}>
                <p><b>{a.fullName}</b> {a.detail}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{a.createdAt}</p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
