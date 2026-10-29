import { readFile } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { getAttachment } from '@/data/comments';
import { fail } from '@/lib/api';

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
