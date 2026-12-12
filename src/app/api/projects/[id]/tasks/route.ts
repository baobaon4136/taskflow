import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { createTask } from '@/data/tasks';
import { dateOrNull, fail, idList, lockedFail, ok } from '@/lib/api';
import { publish } from '@/lib/events';
import { PRIORITIES, type Priority } from '@/lib/types';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if ((await getMemberRole(pid, user.id)) !== 'Manager') return fail('Chỉ Project Manager mới được tạo task', 403);
  const locked = await lockedFail(pid); if (locked) return locked;

  const b = await req.json().catch(() => ({}));
  const title = String(b.title ?? '').trim();
  const startDate = dateOrNull(b.startDate);
  const dueDate = dateOrNull(b.dueDate);
  if (!title) return fail('Tiêu đề không được để trống');
  if (!PRIORITIES.includes(b.priority)) return fail('Mức ưu tiên không hợp lệ');
  if (startDate === undefined || dueDate === undefined) return fail('Ngày không hợp lệ');
  if (startDate && dueDate && dueDate < startDate) return fail('Ngày kết thúc phải sau ngày bắt đầu');

  const id = await createTask(pid, {
    title, description: String(b.description ?? '').trim() || null, priority: b.priority as Priority,
    startDate, dueDate, assigneeIds: idList(b.assigneeIds), labelIds: idList(b.labelIds),
  }, user.id);
  publish(pid, user.id);
  return ok({ id });
}
