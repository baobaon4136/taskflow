import { getCurrentUser } from '@/lib/auth';
import { getMemberRole, setPinned } from '@/data/projects';
import { fail, ok } from '@/lib/api';

/** PATCH {pinned: boolean}: ghim / bỏ ghim dự án cho riêng người dùng (mọi thành viên đều làm được). */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if (!(await getMemberRole(pid, user.id))) return fail('Bạn không thuộc dự án này', 403);
  const { pinned } = await req.json().catch(() => ({}));
  if (typeof pinned !== 'boolean') return fail('Dữ liệu không hợp lệ');
  await setPinned(pid, user.id, pinned);
  return ok();
}
