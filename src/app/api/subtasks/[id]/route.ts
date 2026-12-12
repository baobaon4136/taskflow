import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { deleteSubtask, getSubtask, setSubtaskDone } from '@/data/subtasks';
import { logActivity } from '@/data/activity';
import { publish } from '@/lib/events';
import { fail, lockedFail, ok } from '@/lib/api';

type Ctx = { params: { id: string } };

async function load(ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return { err: fail('Chưa đăng nhập', 401) };
  const sub = await getSubtask(Number(ctx.params.id));
  const task = sub ? await getTask(sub.taskId) : null;
  if (!sub || !task) return { err: fail('Không tìm thấy việc con', 404) };
  if (!(await getMemberRole(task.projectId, user.id))) return { err: fail('Không có quyền', 403) };
  const locked = await lockedFail(task.projectId);
  if (locked) return { err: locked };
  return { user, sub, task };
}

/** PATCH {isDone: boolean} – tích / bỏ tích checklist */
export async function PATCH(req: Request, ctx: Ctx) {
  const r = await load(ctx);
  if (r.err) return r.err;
  const { isDone } = await req.json().catch(() => ({}));
  if (typeof isDone !== 'boolean') return fail('Dữ liệu không hợp lệ');
  await setSubtaskDone(r.sub!.id, isDone);
  await logActivity(r.task!.id, r.user!.id, 'subtask', `${isDone ? 'đã hoàn thành' : 'đã mở lại'} việc con "${r.sub!.title}"`);
  publish(r.task!.projectId, r.user!.id);
  return ok();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const r = await load(ctx);
  if (r.err) return r.err;
  await deleteSubtask(r.sub!.id);
  publish(r.task!.projectId, r.user!.id);
  return ok();
}
