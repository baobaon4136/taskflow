import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { addComment } from '@/data/comments';
import { notifyMentioned, notifyParticipants } from '@/data/notifications';
import { listMembers } from '@/data/projects';
import { findMentions } from '@/lib/mentions';
import { fail, lockedFail, ok } from '@/lib/api';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task || !(await getMemberRole(task.projectId, user.id))) return fail('Không có quyền', 403);
  const locked = await lockedFail(task.projectId); if (locked) return locked;
  const { content } = await req.json().catch(() => ({}));
  const text = String(content ?? '').trim();
  if (!text) return fail('Bình luận trống');
  if (text.length > 2000) return fail('Bình luận tối đa 2000 ký tự');
  await addComment(task.id, user.id, text);
  const mentioned = findMentions(text, await listMembers(task.projectId)).filter((id) => id !== user.id);
  await notifyMentioned(task.id, mentioned, user.id, `${user.fullName} đã nhắc đến bạn trong "${task.title}"`);
  await notifyParticipants(task.id, user.id, `${user.fullName} đã bình luận ở "${task.title}"`, mentioned);
  return ok();
}
