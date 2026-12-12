import { clearSessionCookie, getCurrentUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { ok } from '@/lib/api';

export async function POST() {
  const user = await getCurrentUser();
  if (user) await audit(user.id, 'logout', 'Đăng xuất');
  clearSessionCookie();
  return ok();
}
