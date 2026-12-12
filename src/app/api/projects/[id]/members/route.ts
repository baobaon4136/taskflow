import { getCurrentUser } from '@/lib/auth';
import { addMemberByEmail, getMemberRole, removeMember } from '@/data/projects';
import { fail, lockedFail, ok } from '@/lib/api';

type Ctx = { params: { id: string } };

async function guard(ctx: Ctx) {
  const user = await getCurrentUser();
  if (!user) return { err: fail('Chưa đăng nhập', 401) };
  const pid = Number(ctx.params.id);
  if ((await getMemberRole(pid, user.id)) !== 'Manager') return { err: fail('Chỉ Project Manager mới có quyền này', 403) };
  const locked = await lockedFail(pid);
  if (locked) return { err: locked };
  return { pid };
}

export async function POST(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  const { email } = await req.json().catch(() => ({}));
  const r = await addMemberByEmail(g.pid!, String(email ?? '').trim().toLowerCase());
  if (r === 'not_found') return fail('Không tìm thấy người dùng với email này', 404);
  if (r === 'exists') return fail('Người dùng đã ở trong dự án', 409);
  return ok();
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.err) return g.err;
  const userId = Number(new URL(req.url).searchParams.get('userId'));
  await removeMember(g.pid!, userId);
  return ok();
}
