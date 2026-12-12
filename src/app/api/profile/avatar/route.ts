import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { getAvatarFile, setAvatarFile } from '@/data/users';
import { audit } from '@/lib/audit';
import { fail, ok } from '@/lib/api';

const DIR = path.join(process.cwd(), 'uploads', 'avatars');
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || file.size === 0) return fail('Chưa chọn ảnh');
  const ext = EXT[file.type];
  if (!ext) return fail('Chỉ nhận ảnh PNG, JPG hoặc WebP');
  if (file.size > 1024 * 1024) return fail('Ảnh tối đa 1MB');

  const name = `${user.id}-${randomUUID()}.${ext}`;
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), Buffer.from(await file.arrayBuffer()));
  const old = await getAvatarFile(user.id);
  await setAvatarFile(user.id, name);
  if (old) await unlink(path.join(DIR, old)).catch(() => {});
  await audit(user.id, 'avatar_update', 'Đổi ảnh đại diện');
  return ok();
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const old = await getAvatarFile(user.id);
  await setAvatarFile(user.id, null);
  if (old) await unlink(path.join(DIR, old)).catch(() => {});
  return ok();
}
