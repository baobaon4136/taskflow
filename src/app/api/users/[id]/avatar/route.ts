import { readFile } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getAvatarFile } from '@/data/users';
import { fail } from '@/lib/api';

const TYPE: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const me = await getCurrentUser();
  if (!me) return fail('Chưa đăng nhập', 401);
  const file = await getAvatarFile(Number(params.id));
  if (!file) return fail('Không có ảnh', 404);
  const data = await readFile(path.join(process.cwd(), 'uploads', 'avatars', path.basename(file))).catch(() => null);
  if (!data) return fail('Không có ảnh', 404);
  return new Response(data, {
    headers: { 'Content-Type': TYPE[file.split('.').pop() ?? ''] ?? 'application/octet-stream',
               'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400' },
  });
}
