import { getCurrentUser } from '@/lib/auth';
import { createWorkspace } from '@/data/projects';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const { name } = await req.json().catch(() => ({}));
  const n = String(name ?? '').trim();
  if (n.length < 2) return fail('Tên workspace quá ngắn');
  return ok({ id: await createWorkspace(n, user.id) });
}
