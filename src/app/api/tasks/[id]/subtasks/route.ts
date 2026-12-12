import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { addSubtask } from '@/data/subtasks';
import { publish } from '@/lib/events';
import { fail, lockedFail, ok } from '@/lib/api';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task || !(await getMemberRole(task.projectId, user.id))) return fail('Không có quyền', 403);
  const locked = await lockedFail(task.projectId); if (locked) return locked;
  const { title } = await req.json().catch(() => ({}));
  const t = String(title ?? '').trim();
  if (!t) return fail('Tiêu đề việc con không được để trống');
  if (t.length > 200) return fail('Tiêu đề tối đa 200 ký tự');
  await addSubtask(task.id, t);
  publish(task.projectId, user.id);
  return ok();
}
