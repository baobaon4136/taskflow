import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { addManualTime, startTimer, stopTimer } from '@/data/time';
import { logActivity } from '@/data/activity';
import { fail, lockedFail, ok } from '@/lib/api';

/** POST {action: 'start' | 'stop' | 'add', minutes?} – ghi nhận thời gian làm việc trên task. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task || !(await getMemberRole(task.projectId, user.id))) return fail('Không có quyền', 403);
  const locked = await lockedFail(task.projectId);
  if (locked) return locked;

  const b = await req.json().catch(() => ({}));
  if (b.action === 'start') {
    await startTimer(task.id, user.id);
  } else if (b.action === 'stop') {
    const sec = await stopTimer(task.id, user.id);
    if (sec >= 60) await logActivity(task.id, user.id, 'time', `đã ghi nhận ${Math.round(sec / 60)} phút làm việc`);
  } else if (b.action === 'add') {
    const m = Number(b.minutes);
    if (!Number.isInteger(m) || m < 1 || m > 1440) return fail('Số phút phải từ 1 đến 1440');
    await addManualTime(task.id, user.id, m);
    await logActivity(task.id, user.id, 'time', `đã ghi nhận thủ công ${m} phút làm việc`);
  } else return fail('Hành động không hợp lệ');
  return ok();
}
