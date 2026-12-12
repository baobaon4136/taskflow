import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { deleteComment, getComment, updateComment } from '@/data/comments';
import { logActivity } from '@/data/activity';
import { notifyMentioned } from '@/data/notifications';
import { listMembers } from '@/data/projects';
import { findMentions } from '@/lib/mentions';
import { fail, lockedFail, ok } from '@/lib/api';

type Ctx = { params: { id: string } };

/** Chỉ chính người viết mới được sửa hoặc xoá bình luận của mình (và dự án không bị lưu trữ). */
async function load(ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return { err: fail('Chưa đăng nhập', 401) };
  const c = await getComment(Number(ctx.params.id));
  const task = c ? await getTask(c.taskId) : null;
  if (!c || !task) return { err: fail('Không tìm thấy bình luận', 404) };
  if (!(await getMemberRole(task.projectId, user.id))) return { err: fail('Không có quyền', 403) };
  if (c.userId !== user.id) return { err: fail('Bạn chỉ được sửa hoặc xoá bình luận của chính mình', 403) };
  const locked = await lockedFail(task.projectId);
  if (locked) return { err: locked };
  return { user, c, task };
}

export async function PATCH(req: Request, ctx: Ctx) {
  const r = await load(ctx);
  if (r.err) return r.err;
  const { content } = await req.json().catch(() => ({}));
  const text = String(content ?? '').trim();
  if (!text) return fail('Bình luận không được để trống');
  if (text.length > 2000) return fail('Bình luận tối đa 2000 ký tự');
  if (text === r.c!.content) return ok(); // không đổi gì
  await updateComment(r.c!.id, text);
  // chỉ báo cho những người MỚI được nhắc tên sau khi sửa
  const members = await listMembers(r.task!.projectId);
  const before = new Set(findMentions(r.c!.content, members));
  const added = findMentions(text, members).filter((id) => !before.has(id) && id !== r.user!.id);
  await notifyMentioned(r.task!.id, added, r.user!.id, `${r.user!.fullName} đã nhắc đến bạn trong "${r.task!.title}"`);
  await logActivity(r.task!.id, r.user!.id, 'comment', 'đã sửa một bình luận');
  return ok();
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const r = await load(ctx);
  if (r.err) return r.err;
  await deleteComment(r.c!.id);
  await logActivity(r.task!.id, r.user!.id, 'comment', 'đã xoá một bình luận');
  return ok();
}
