import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { cloneTask, getTask } from '@/data/tasks';
import { publish } from '@/lib/events';
import { fail, lockedFail, ok } from '@/lib/api';

/** POST: nhân bản task (chỉ Manager); trả về mã task mới. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task) return fail('Không tìm thấy task', 404);
  if ((await getMemberRole(task.projectId, user.id)) !== 'Manager') return fail('Chỉ Project Manager mới được nhân bản task', 403);
  const locked = await lockedFail(task.projectId);
  if (locked) return locked;
  const id = await cloneTask(task, user.id);
  publish(task.projectId, user.id);
  return ok({ id });
}
