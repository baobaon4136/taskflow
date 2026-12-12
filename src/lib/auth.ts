import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { findUserById } from '@/data/users';
import type { User } from './types';

const secret = () =>
  new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-only-secret-change-me-in-env-file');

export async function setSessionCookie(uid: number) {
  const token = await new SignJWT({ uid })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(secret());
  cookies().set('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.COOKIE_SECURE === 'true',
  });
}

export function clearSessionCookie() {
  cookies().delete('session');
}

/** Lấy user hiện tại (kiểm tra lại DB để khoá tài khoản có hiệu lực ngay). */
export async function getCurrentUser(): Promise<User | null> {
  const token = cookies().get('session')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const user = await findUserById(Number(payload.uid));
    return user && user.isActive ? user : null;
  } catch {
    return null;
  }
}

export async function requireUser(opts: { allowMustChange?: boolean } = {}): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  // Sau khi Admin đặt lại mật khẩu, người dùng bị buộc đổi mật khẩu trước khi dùng tiếp
  if (user.mustChangePassword && !opts.allowMustChange) redirect('/profile?force=1');
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.systemRole !== 'Admin') redirect('/dashboard');
  return user;
}
