'use client';
import { useState } from 'react';
import Avatar from './Avatar';
import { useApi } from './useApi';

interface C { id: number; fullName: string; content: string; createdAt: string; editedAt: string | null }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Tô sáng các @tên thành viên trong nội dung bình luận. */
function renderContent(text: string, names: string[]) {
  if (!names.length) return text;
  const sorted = [...names].sort((a, b) => b.length - a.length);
  const re = new RegExp('(@(?:' + sorted.map(esc).join('|') + ')(?![\\p{L}\\p{N}]))', 'giu');
  return text.split(re).map((part, i) => (i % 2 === 1
    ? <span key={i} className="rounded bg-teal-500/15 px-1 font-medium text-teal-400">{part}</span> : part));
}

export default function CommentItem({ c, mine, locked, memberNames = [] }: { c: C; mine: boolean; locked?: boolean; memberNames?: string[] }) {
  const { call, error, busy } = useApi();
  const [editing, setEditing] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const content = String(new FormData(e.currentTarget).get('content') ?? '');
    if (await call(`/api/comments/${c.id}`, 'PATCH', { content })) setEditing(false);
  }

  return (
    <div className="rounded-lg bg-slate-100 p-3 text-sm dark:bg-surface">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-2"><Avatar name={c.fullName} size={24} /><b>{c.fullName}</b></span>
        <span>{c.createdAt}{c.editedAt && <span title={`Sửa lúc ${c.editedAt}`} className="ml-1 italic">(đã sửa)</span>}</span>
      </div>

      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <textarea name="content" defaultValue={c.content} rows={3} required maxLength={2000} autoFocus className="input" />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button className="btn !px-3 !py-1.5" disabled={busy}>Lưu</button>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Huỷ</button>
          </div>
        </form>
      ) : (
        <>
          <p className="whitespace-pre-wrap">{renderContent(c.content, memberNames)}</p>
          {mine && !locked && (
            <div className="mt-2 flex gap-3 text-xs">
              <button className="text-teal-400 hover:underline" onClick={() => setEditing(true)}>Sửa</button>
              <button className="text-red-400 hover:underline" disabled={busy}
                onClick={() => confirm('Xoá bình luận này?') && call(`/api/comments/${c.id}`, 'DELETE')}>Xoá</button>
              {error && <span className="text-red-400">{error}</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
