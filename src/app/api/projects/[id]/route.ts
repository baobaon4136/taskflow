import { unlink } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { deleteProject, getMemberRole, getProject, setArchived } from '@/data/projects';
import { audit } from '@/lib/audit';
import { publish } from '@/lib/events';
import { fail, ok } from '@/lib/api';

/** Xoá dự án: chỉ Project Manager của dự án đó. */
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if (!Number.isInteger(pid)) return fail('Mã dự án không hợp lệ');
  if ((await getMemberRole(pid, user.id)) !== 'Manager') return fail('Chỉ Project Manager mới được xoá dự án', 403);

  const proj = await getProject(pid);
  const stored = await deleteProject(pid);
  await audit(user.id, 'project_delete', `Xoá dự án "${proj?.name ?? pid}" (#${pid})`);
  await Promise.all(stored.map((n) => unlink(path.join(process.cwd(), 'uploads', n)).catch(() => {})));
  publish(pid, user.id, 'deleted'); // những người đang mở dự án sẽ được nạp lại và thấy trang không còn tồn tại
  return ok();
}

/** PATCH {archived: boolean}: lưu trữ / khôi phục dự án (chỉ Manager). */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if ((await getMemberRole(pid, user.id)) !== 'Manager') return fail('Chỉ Project Manager mới được lưu trữ dự án', 403);
  const { archived } = await req.json().catch(() => ({}));
  if (typeof archived !== 'boolean') return fail('Dữ liệu không hợp lệ');
  const proj = await getProject(pid);
  await setArchived(pid, archived);
  await audit(user.id, archived ? 'project_archive' : 'project_restore', `${archived ? 'Lưu trữ' : 'Khôi phục'} dự án "${proj?.name ?? pid}" (#${pid})`);
  publish(pid, user.id, 'archived');
  return ok();
}
