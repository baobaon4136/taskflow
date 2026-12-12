import { randomBytes } from 'crypto';
import { getCurrentUser } from '@/lib/auth';
import { findUserById, setPassword } from '@/data/users';
import { hashPassword } from '@/lib/password';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

/** Quên mật khẩu: Admin đặt lại → sinh mật khẩu tạm (hiện đúng 1 lần), người dùng bị buộc đổi khi đăng nhập. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const me = await getCurrentUser();
  if (!me || me.systemRole !== 'Admin') return fail('Chỉ System Admin mới có quyền', 403);
  const id = Number(params.id);
  if (id === me.id) return fail('Hãy đổi mật khẩu của bạn ở trang Hồ sơ');
  const target = await findUserById(id);
  if (!target) return fail('Không tìm thấy người dùng', 404);

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(10);
  const temp = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('') + '@1';
  await setPassword(id, hashPassword(temp), true);
  await audit(me.id, 'admin_reset_password', `Đặt lại mật khẩu cho ${target.email}`);
  return ok({ tempPassword: temp });
}
