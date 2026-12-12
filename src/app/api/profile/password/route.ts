import { getCurrentUser } from '@/lib/auth';
import { getPasswordHash, setPassword } from '@/data/users';
import { hashPassword, verifyPassword } from '@/lib/password';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const b = await req.json().catch(() => ({}));
  const current = String(b.current ?? '');
  const next = String(b.next ?? '');
  const hash = await getPasswordHash(user.id);
  if (!hash || !verifyPassword(current, hash)) {
    await audit(user.id, 'password_change_failed', 'Đổi mật khẩu thất bại: sai mật khẩu hiện tại');
    return fail('Mật khẩu hiện tại không đúng');
  }
  if (next.length < 6) return fail('Mật khẩu mới tối thiểu 6 ký tự');
  if (next === current) return fail('Mật khẩu mới phải khác mật khẩu hiện tại');
  await setPassword(user.id, hashPassword(next), false);
  await audit(user.id, 'password_change', 'Đổi mật khẩu');
  return ok();
}
