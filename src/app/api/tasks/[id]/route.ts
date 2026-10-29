import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { deleteTask, getTask, updateStatus, updateTask } from '@/data/tasks';
import { dateOrNull, fail, ok } from '@/lib/api';
import { PRIORITIES, STATUSES, type Priority, type Status } from '@/lib/types';

type Ctx = { params: { id: string } };

/** PATCH {status}  -> mọi thành viên dự án (kéo thả Kanban)
 *  PATCH {title,...} -> chỉ Project Manager */
export async function PATCH(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task) return fail('Không tìm thấy task', 404);
  const role = await getMemberRole(task.projectId, user.id);
  if (!role) return fail('Bạn không thuộc dự án này', 403);

  const b = await req.json().catch(() => ({}));
  if (b.status !== undefined && b.title === undefined) {
    if (!STATUSES.includes(b.status)) return fail('Trạng thái không hợp lệ');
    await updateStatus(task, b.status as Status, user.id);
    return ok();
  }

  if (role !== 'Manager') return fail('Chỉ Project Manager mới được sửa thông tin task', 403);
  const title = String(b.title ?? '').trim();
  const startDate = dateOrNull(b.startDate);
  const dueDate = dateOrNull(b.dueDate);
  if (!title) return fail('Tiêu đề không được để trống');
  if (!PRIORITIES.includes(b.priority)) return fail('Mức ưu tiên không hợp lệ');
  if (startDate === undefined || dueDate === undefined) return fail('Ngày không hợp lệ');
  if (startDate && dueDate && dueDate < startDate) return fail('Ngày kết thúc phải sau ngày bắt đầu');
  await updateTask(task, {
    title, description: String(b.description ?? '').trim() || null, priority: b.priority as Priority,
    startDate, dueDate, assigneeIds: (Array.isArray(b.assigneeIds) ? b.assigneeIds : []).map(Number).filter(Number.isInteger),
  }, user.id);
  return ok();
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task) return fail('Không tìm thấy task', 404);
  if ((await getMemberRole(task.projectId, user.id)) !== 'Manager') return fail('Không đủ quyền', 403);
  await deleteTask(task.id);
  return ok();
}
