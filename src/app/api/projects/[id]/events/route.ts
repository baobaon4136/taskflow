import { getCurrentUser } from '@/lib/auth';
import { getMemberRole } from '@/data/projects';
import { subscribe } from '@/lib/events';
import { fail } from '@/lib/api';

export const dynamic = 'force-dynamic';

/** Server-Sent Events: đẩy sự kiện "change" tới mọi trình duyệt đang mở bảng Kanban của dự án. */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if (!(await getMemberRole(pid, user.id))) return fail('Không có quyền', 403);

  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (s: string) => { try { controller.enqueue(enc.encode(s)); } catch { /* đã đóng */ } };
      send('retry: 3000\n\n');
      const off = subscribe(pid, (e) => send(`event: change\ndata: ${JSON.stringify(e)}\n\n`));
      const heartbeat = setInterval(() => send(': ping\n\n'), 25000); // giữ kết nối sống
      cleanup = () => { off(); clearInterval(heartbeat); try { controller.close(); } catch { /* đã đóng */ } };
      req.signal.addEventListener('abort', cleanup);
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' },
  });
}
