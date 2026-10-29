import { findAuthByEmail } from '@/data/users';
import { verifyPassword } from '@/lib/password';
import { setSessionCookie } from '@/lib/auth';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? '').trim().toLowerCase();
  const user = await findAuthByEmail(email);
  if (!user || !user.isActive || !verifyPassword(String(body.password ?? ''), user.passwordHash))
    return fail('Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khoá', 401);
  await setSessionCookie(user.id);
  return ok();
}
