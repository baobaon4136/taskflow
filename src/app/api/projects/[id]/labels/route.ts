import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { createLabel, deleteLabel } from '@/data/labels';
import { publish } from '@/lib/events';
import { fail, lockedFail, ok } from '@/lib/api';

type Ctx = { params: { id: string } };

async function guard(ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return { err: fail('Chưa đăng nhập', 401) };
  const pid = Number(ctx.params.id);
  if ((await getMemberRole(pid, user.id)) !== 'Manager') return { err: fail('Chỉ Project Manager mới quản lý nhãn', 403) };
  const locked = await lockedFail(pid);
  if (locked) return { err: locked };
  return { user, pid };
}

export async function POST(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? '').trim();
  const color = String(b.color ?? '');
  if (name.length < 1 || name.length > 40) return fail('Tên nhãn từ 1 đến 40 ký tự');
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return fail('Màu không hợp lệ');
  if ((await createLabel(g.pid!, name, color)) === 'exists') return fail('Nhãn này đã tồn tại', 409);
  publish(g.pid!, g.user!.id);
  return ok();
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  await deleteLabel(g.pid!, Number(new URL(req.url).searchParams.get('labelId')));
  publish(g.pid!, g.user!.id);
  return ok();
}
