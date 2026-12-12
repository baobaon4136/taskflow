// Biểu đồ vẽ bằng SVG/HTML thuần ngay trên máy chủ (không cần thư viện biểu đồ, không tốn JavaScript phía client)

export function BarList({ items }: { items: { label: string; value: number; color: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.label}>
          <div className="mb-1 flex justify-between text-sm"><span>{i.label}</span><b>{i.value}</b></div>
          <div className="h-3 rounded bg-slate-200 dark:bg-slate-700">
            <div className="h-3 rounded" style={{ width: `${(i.value / max) * 100}%`, background: i.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

interface Series { name: string; values: (number | null)[]; color: string; dashed?: boolean }

export function LineChart({ labels, series }: { labels: string[]; series: Series[] }) {
  const W = 640, H = 270, L = 40, R = 16, T = 16, B = 40;
  const n = labels.length;
  if (n === 0) return <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>;
  const max = Math.max(1, ...series.flatMap((s) => s.values.filter((v): v is number => v !== null)));
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((max * i) / 4));
  const step = Math.max(1, Math.ceil(n / 7));

  const path = (vals: (number | null)[]) => {
    let d = '', pen = false;
    vals.forEach((v, i) => {
      if (v === null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `; pen = true;
    });
    return d;
  };

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ đường">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-slate-300 dark:stroke-slate-600" strokeWidth={1} />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize={11} className="fill-slate-500 dark:fill-slate-400">{t}</text>
          </g>
        ))}
        {labels.map((l, i) => i % step === 0 && (
          <text key={l} x={x(i)} y={H - 18} textAnchor="middle" fontSize={11} className="fill-slate-500 dark:fill-slate-400">{l.slice(5)}</text>
        ))}
        {series.map((s) => (
          <g key={s.name}>
            <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? '6 5' : undefined} />
            {!s.dashed && s.values.map((v, i) => v !== null && <circle key={i} cx={x(i)} cy={y(v)} r={3} fill={s.color} />)}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex gap-4 text-xs">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1">
            <span className="inline-block h-0.5 w-5" style={{ background: s.color }} />{s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
