import { getCurrentUser } from '@/lib/auth';
import { updateProfileName } from '@/data/users';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const { fullName } = await req.json().catch(() => ({}));
  const name = String(fullName ?? '').trim();
  if (name.length < 2 || name.length > 100) return fail('Họ tên từ 2 đến 100 ký tự');
  await updateProfileName(user.id, name);
  await audit(user.id, 'profile_update', `Đổi họ tên từ "${user.fullName}" sang "${name}"`);
  return ok();
}
