import { getCurrentUser } from '@/lib/auth';
import { updateUser } from '@/data/users';
import { fail, ok } from '@/lib/api';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const me = await getCurrentUser();
  if (!me || me.systemRole !== 'Admin') return fail('Chỉ System Admin mới có quyền', 403);
  const id = Number(params.id);
  const b = await req.json().catch(() => ({}));
  if (id === me.id) return fail('Không thể tự khoá hoặc hạ quyền chính mình');
  const patch: { isActive?: boolean; systemRole?: 'Admin' | 'User' } = {};
  if (typeof b.isActive === 'boolean') patch.isActive = b.isActive;
  if (b.systemRole === 'Admin' || b.systemRole === 'User') patch.systemRole = b.systemRole;
  await updateUser(id, patch);
  return ok();
}
