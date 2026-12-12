import { readFile, unlink } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { deleteAttachment, getAttachment } from '@/data/comments';
import { logActivity } from '@/data/activity';
import { fail, ok } from '@/lib/api';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const att = await getAttachment(Number(params.id));
  if (!att) return fail('Không tìm thấy file', 404);
  const task = await getTask(att.taskId);
  if (!task || !(await getMemberRole(task.projectId, user.id))) return fail('Không có quyền', 403);
  const data = await readFile(path.join(process.cwd(), 'uploads', att.storedName)).catch(() => null);
  if (!data) return fail('File không còn tồn tại', 404);
  return new Response(data, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(att.fileName)}`,
    },
  });
}

/** Xoá tài liệu: chỉ người đã tải lên hoặc Project Manager của dự án. */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const att = await getAttachment(Number(params.id));
  if (!att) return fail('Không tìm thấy file', 404);
  const task = await getTask(att.taskId);
  if (!task) return fail('Không tìm thấy task', 404);
  const role = await getMemberRole(task.projectId, user.id);
  if (!role) return fail('Không có quyền', 403);
  if (role !== 'Manager' && att.userId !== user.id) return fail('Chỉ người tải lên hoặc Project Manager mới được xoá', 403);

  await deleteAttachment(att.id);
  await unlink(path.join(process.cwd(), 'uploads', att.storedName)).catch(() => {}); // file có thể đã mất
  await logActivity(task.id, user.id, 'attach', `đã xoá tài liệu "${att.fileName}"`);
  return ok();
}
