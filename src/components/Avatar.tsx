const PALETTE = ['#0ea5e9', '#14b8a6', '#f59e0b', '#f43f5e', '#8b5cf6', '#22c55e', '#ec4899', '#f97316'];

export function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

function colorOf(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export default function Avatar({ name, size = 28, src }: { name: string; size?: number; src?: string | null }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} title={name} width={size} height={size}
      className="inline-block shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-panel" style={{ width: size, height: size }} />;
  }
  return (
    <span title={name} aria-label={name}
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-panel"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4), background: colorOf(name) }}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 4, size = 28 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span className="inline-flex -space-x-2">
      {shown.map((n) => <Avatar key={n} name={n} size={size} />)}
      {rest > 0 && (
        <span className="inline-flex items-center justify-center rounded-full bg-slate-300 text-xs font-semibold text-slate-700 ring-2 ring-white dark:bg-slate-600 dark:text-slate-100 dark:ring-panel"
          style={{ width: size, height: size }}>+{rest}</span>
      )}
    </span>
  );
}
