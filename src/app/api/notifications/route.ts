import { getCurrentUser } from '@/lib/auth';
import { listDueSoon, listNotifications, markAllRead, unreadCount } from '@/data/notifications';
import { fail, ok } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const [items, unread, dueSoon] = await Promise.all([listNotifications(user.id), unreadCount(user.id), listDueSoon(user.id)]);
  return ok({ items, unread, dueSoon });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  await markAllRead(user.id);
  return ok();
}
