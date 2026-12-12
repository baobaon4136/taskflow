import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC = ['/login', '/register', '/forgot-password', '/api/auth/login', '/api/auth/register'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  const token = req.cookies.get('session')?.value;
  let ok = false;
  if (token) {
    try {
      const key = new TextEncoder().encode(
        process.env.AUTH_SECRET || 'dev-only-secret-change-me-in-env-file',
      );
      await jwtVerify(token, key);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (ok) return NextResponse.next();
  if (pathname.startsWith('/api/'))
    return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
