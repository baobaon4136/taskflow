import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { searchTasks } from '@/data/tasks';
import { PRIORITY_STYLE, isOverdue } from '@/lib/utils';
import LabelChip from '@/components/LabelChip';
import { AvatarStack } from '@/components/Avatar';

export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const user = await requireUser();
  const q = (searchParams.q ?? '').trim().slice(0, 100);
  const results = q ? await searchTasks(user.id, q) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Tìm kiếm</h1>
      <form method="get" className="flex gap-2">
        <input name="q" defaultValue={q} autoFocus className="input" placeholder="Gõ từ khoá, ví dụ: thiet ke giao dien" />
        <button className="btn">Tìm</button>
      </form>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Tìm trong tiêu đề, mô tả, nhãn, việc con và bình luận của mọi dự án bạn tham gia. Không phân biệt hoa thường và dấu; nhiều từ khoá phải cùng khớp.
      </p>

      {q && <p className="text-sm">{results.length === 0 ? `Không có kết quả cho "${q}".` : `${results.length} kết quả cho "${q}"${results.length === 50 ? ' (hiển thị 50 đầu tiên)' : ''}`}</p>}

      <ul className="space-y-3">
        {results.map((t) => {
          const late = isOverdue(t.status, t.dueDate);
          return (
            <li key={t.id}>
              <Link href={`/tasks/${t.id}`} className={`card card-hover block hover:border-teal-500 ${late ? 'border-red-500/60' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{t.title}</span>
                  <span className={`badge ${PRIORITY_STYLE[t.priority]}`}>{t.priority}</span>
                  <span className="badge bg-slate-200 dark:bg-slate-700">{t.status}</span>
                  {t.labels.map((l) => <LabelChip key={l.id} label={l} />)}
                </div>
                {t.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{t.description}</p>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>📁 {t.projectName}{t.dueDate && <span className={late ? 'ml-3 font-semibold text-red-400' : 'ml-3'}>{late ? '⚠ Trễ hạn ' : '📅 '}{t.dueDate}</span>}{t.subtaskTotal > 0 && <span className="ml-3">☑ {t.subtaskDone}/{t.subtaskTotal}</span>}</span>
                  {t.assigneeNames && <AvatarStack names={t.assigneeNames.split(', ')} size={22} />}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
