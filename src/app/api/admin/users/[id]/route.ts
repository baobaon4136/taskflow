import { getCurrentUser } from '@/lib/auth';
import { findUserById, updateUser } from '@/data/users';
import { audit } from '@/lib/audit';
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
  const target = await findUserById(id);
  await updateUser(id, patch);
  if (target) {
    if (patch.isActive !== undefined) await audit(me.id, patch.isActive ? 'admin_unlock' : 'admin_lock', `${patch.isActive ? 'Mở khoá' : 'Khoá'} tài khoản ${target.email}`);
    if (patch.systemRole) await audit(me.id, 'admin_role', `Đổi quyền hệ thống của ${target.email} thành ${patch.systemRole}`);
  }
  return ok();
}
