import { findAuthByEmail, recordLoginFailure, resetLoginFailures } from '@/data/users';
import { verifyPassword } from '@/lib/password';
import { setSessionCookie } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? '').trim().toLowerCase();
  const user = await findAuthByEmail(email);

  // Đang bị khoá tạm do nhập sai nhiều lần
  if (user && user.lockMinutes > 0) {
    await audit(user.id, 'login_blocked', 'Đăng nhập bị chặn vì tài khoản đang khoá tạm');
    return fail(`Tài khoản bị khoá tạm do nhập sai mật khẩu nhiều lần. Thử lại sau khoảng ${user.lockMinutes} phút.`, 429);
  }

  if (!user || !user.isActive || !verifyPassword(String(body.password ?? ''), user.passwordHash)) {
    if (user && user.isActive) {
      const locked = await recordLoginFailure(user.id);
      await audit(user.id, locked ? 'login_locked' : 'login_failed', locked ? 'Sai mật khẩu 5 lần liên tiếp: khoá tạm 15 phút' : 'Đăng nhập sai mật khẩu');
    } else {
      await audit(user?.id ?? null, 'login_failed', `Đăng nhập thất bại: ${email.slice(0, 120) || '(trống)'}${user ? ' (tài khoản bị khoá)' : ''}`);
    }
    return fail('Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khoá', 401);
  }

  await resetLoginFailures(user.id);
  await setSessionCookie(user.id);
  await audit(user.id, 'login', 'Đăng nhập thành công');
  return ok({ ok: true, mustChange: user.mustChangePassword });
}
