import { createUser, findAuthByEmail } from '@/data/users';
import { hashPassword } from '@/lib/password';
import { setSessionCookie } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const fullName = String(b.fullName ?? '').trim();
  const email = String(b.email ?? '').trim().toLowerCase();
  const password = String(b.password ?? '');
  if (fullName.length < 2) return fail('Họ tên quá ngắn');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Email không hợp lệ');
  if (password.length < 6) return fail('Mật khẩu tối thiểu 6 ký tự');
  if (await findAuthByEmail(email)) return fail('Email đã được đăng ký', 409);
  const id = await createUser(fullName, email, hashPassword(password));
  await setSessionCookie(id);
  await audit(id, 'register', `Đăng ký tài khoản mới: ${email}`);
  return ok();
}
