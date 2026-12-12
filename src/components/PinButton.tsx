'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Nút ghim dự án yêu thích. variant "icon" nằm trên thẻ dự án, "pill" nằm trong banner dự án. */
export default function PinButton({ projectId, pinned, variant = 'icon' }: { projectId: number; pinned: boolean; variant?: 'icon' | 'pill' }) {
  const router = useRouter();
  const [on, setOn] = useState(pinned);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    const next = !on;
    setOn(next); setBusy(true); // cập nhật lạc quan
    const res = await fetch(`/api/projects/${projectId}/pin`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pinned: next }),
    });
    setBusy(false);
    if (!res.ok) { setOn(!next); return; }
    router.refresh();
  }

  const label = on ? 'Bỏ ghim dự án' : 'Ghim dự án lên đầu';
  if (variant === 'pill') {
    return (
      <button onClick={toggle} disabled={busy} aria-pressed={on} title={label}
        className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25 disabled:opacity-60">
        <span className={on ? 'text-amber-300' : ''}>{on ? '★' : '☆'}</span> {on ? 'Đã ghim' : 'Ghim'}
      </button>
    );
  }
  return (
    <button onClick={toggle} disabled={busy} aria-pressed={on} aria-label={label} title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none backdrop-blur transition hover:scale-110 active:scale-95 disabled:opacity-60
        ${on ? 'bg-black/45 text-amber-300' : 'bg-black/35 text-white/90 hover:text-amber-200'}`}>
      {on ? '★' : '☆'}
    </button>
  );
}
