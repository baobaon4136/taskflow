import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { getTask } from '@/data/tasks';
import { addAttachment } from '@/data/comments';
import { logActivity } from '@/data/activity';
import { fail, lockedFail, ok } from '@/lib/api';

const MAX = 5 * 1024 * 1024;
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const task = await getTask(Number(params.id));
  if (!task || !(await getMemberRole(task.projectId, user.id))) return fail('Không có quyền', 403);
  const locked = await lockedFail(task.projectId); if (locked) return locked;

  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || file.size === 0) return fail('Chưa chọn file');
  if (file.size > MAX) return fail('File tối đa 5MB');

  const stored = randomUUID();
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, stored), Buffer.from(await file.arrayBuffer()));
  await addAttachment(task.id, user.id, file.name.slice(0, 255), stored, file.size);
  await logActivity(task.id, user.id, 'attach', `đã đính kèm tài liệu "${file.name}"`);
  return ok();
}
