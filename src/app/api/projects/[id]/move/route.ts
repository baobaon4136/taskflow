import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask, moveTask } from '@/data/tasks';
import { publish } from '@/lib/events';
import { unfinishedBlockers } from '@/data/dependencies';
import { fail, lockedFail, ok } from '@/lib/api';
import { STATUSES, type Status } from '@/lib/types';

/** POST {taskId, status, orderedIds?}  – kéo thả: đổi cột và/hoặc sắp xếp lại thứ tự thẻ. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if (!(await getMemberRole(pid, user.id))) return fail('Bạn không thuộc dự án này', 403);
  const locked = await lockedFail(pid); if (locked) return locked;

  const b = await req.json().catch(() => ({}));
  const task = await getTask(Number(b.taskId));
  if (!task || task.projectId !== pid) return fail('Không tìm thấy task', 404);
  if (!STATUSES.includes(b.status)) return fail('Trạng thái không hợp lệ');
  if (b.status === 'Done' && task.status !== 'Done') {
    const blockers = await unfinishedBlockers(task.id);
    if (blockers.length) return fail(`Chưa thể hoàn thành: cần xong trước ${blockers.map((x) => `"${x}"`).join(', ')}`, 409);
  }

  let ordered: number[] | null = null;
  if (b.orderedIds !== undefined) {
    if (!Array.isArray(b.orderedIds) || b.orderedIds.length > 500) return fail('Danh sách thứ tự không hợp lệ');
    const list: number[] = b.orderedIds.map(Number);
    if (!list.every(Number.isInteger) || !list.includes(task.id) || new Set(list).size !== list.length)
      return fail('Danh sách thứ tự không hợp lệ');
    ordered = list;
  }
  await moveTask(task, b.status as Status, ordered, user.id);
  publish(pid, user.id);
  return ok();
}
