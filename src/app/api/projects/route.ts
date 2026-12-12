import { getCurrentUser } from '@/lib/auth';
import { createProject } from '@/data/projects';
import { audit } from '@/lib/audit';
import { templateByKey } from '@/lib/templates';
import { fail, ok } from '@/lib/api';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? '').trim();
  if (name.length < 2) return fail('Tên dự án quá ngắn');
  const tpl = templateByKey(b.templateKey);
  const id = await createProject(Number(b.workspaceId), name, String(b.description ?? '').trim() || null, user.id, tpl?.key);
  if (!id) return fail('Workspace không tồn tại hoặc bạn không phải chủ workspace', 403);
  await audit(user.id, 'project_create', `Tạo dự án "${name}" (#${id})${tpl ? ` từ mẫu "${tpl.name}"` : ''}`);
  return ok({ id });
}
