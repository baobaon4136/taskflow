import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { addDependency, removeDependency } from '@/data/dependencies';
import { logActivity } from '@/data/activity';
import { publish } from '@/lib/events';
import { fail, lockedFail, ok } from '@/lib/api';

type Ctx = { params: { id: string } };

async function guard(ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return { err: fail('Chưa đăng nhập', 401) };
  const task = await getTask(Number(ctx.params.id));
  if (!task) return { err: fail('Không tìm thấy task', 404) };
  if ((await getMemberRole(task.projectId, user.id)) !== 'Manager') return { err: fail('Chỉ Project Manager mới quản lý phụ thuộc', 403) };
  const locked = await lockedFail(task.projectId);
  if (locked) return { err: locked };
  return { user, task };
}

/** POST {dependsOnId}: task này chỉ hoàn thành được sau khi dependsOnId xong. */
export async function POST(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  const { dependsOnId } = await req.json().catch(() => ({}));
  const target = await getTask(Number(dependsOnId));
  if (!target) return fail('Không tìm thấy công việc cần phụ thuộc', 404);
  const r = await addDependency(g.task!.id, target.id);
  if (r === 'self') return fail('Một công việc không thể phụ thuộc vào chính nó');
  if (r === 'other_project') return fail('Chỉ được phụ thuộc vào công việc trong cùng dự án');
  if (r === 'exists') return fail('Phụ thuộc này đã tồn tại', 409);
  if (r === 'cycle') return fail('Không thể thêm: sẽ tạo vòng phụ thuộc (A cần B, B lại cần A)', 409);
  await logActivity(g.task!.id, g.user!.id, 'dependency', `đã thêm phụ thuộc: cần hoàn thành "${target.title}" trước`);
  publish(g.task!.projectId, g.user!.id);
  return ok();
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  const dep = Number(new URL(req.url).searchParams.get('dependsOnId'));
  const target = await getTask(dep);
  await removeDependency(g.task!.id, dep);
  await logActivity(g.task!.id, g.user!.id, 'dependency', `đã gỡ phụ thuộc vào "${target?.title ?? '#' + dep}"`);
  publish(g.task!.projectId, g.user!.id);
  return ok();
}
