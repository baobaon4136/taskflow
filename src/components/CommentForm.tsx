'use client';
import { useRef, useState } from 'react';
import { norm } from '@/lib/mentions';
import { useApi } from './useApi';

/** Ô viết bình luận có gợi ý @tên: gõ "@" rồi vài chữ để chọn thành viên trong dự án. */
export default function CommentForm({ taskId, members = [] }: { taskId: number; members?: string[] }) {
  const { call, error, busy } = useApi();
  const [text, setText] = useState('');
  const [sug, setSug] = useState<string[]>([]);
  const [at, setAt] = useState(-1);
  const ta = useRef<HTMLTextAreaElement>(null);

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const v = e.target.value;
    setText(v);
    const caret = e.target.selectionStart ?? v.length;
    const idx = v.lastIndexOf('@', caret - 1);
    if (idx >= 0 && (idx === 0 || /\s/.test(v[idx - 1]))) {
      const q = v.slice(idx + 1, caret);
      if (q.length <= 30 && !q.includes('\n')) {
        const nq = norm(q);
        const hits = members.filter((n) => norm(n).startsWith(nq) || norm(n).split(' ').some((w) => w.startsWith(nq))).slice(0, 5);
        setSug(hits); setAt(idx);
        return;
      }
    }
    setSug([]);
  }

  function pick(name: string) {
    const caret = ta.current?.selectionStart ?? text.length;
    const next = text.slice(0, at) + '@' + name + ' ' + text.slice(caret);
    setText(next); setSug([]);
    requestAnimationFrame(() => { ta.current?.focus(); const p = at + name.length + 2; ta.current?.setSelectionRange(p, p); });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await call(`/api/tasks/${taskId}/comments`, 'POST', { content: text })) setText('');
  }

  return (
    <form onSubmit={submit} className="relative space-y-2">
      <textarea ref={ta} value={text} onChange={onChange} rows={2} className="input" required maxLength={2000}
        placeholder={members.length ? 'Viết bình luận… (gõ @ để nhắc tên đồng đội)' : 'Viết bình luận…'} />
      {sug.length > 0 && (
        <ul className="absolute left-0 right-0 z-20 -mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-lg dark:border-slate-600 dark:bg-panel" role="listbox">
          {sug.map((n) => (
            <li key={n}><button type="button" role="option" onMouseDown={(e) => { e.preventDefault(); pick(n); }}
              className="block w-full px-3 py-1.5 text-left hover:bg-teal-500/15">@{n}</button></li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn" disabled={busy}>Gửi bình luận</button>
    </form>
  );
}
