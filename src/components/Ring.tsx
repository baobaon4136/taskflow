/** Vòng tròn tiến độ SVG (thuần máy chủ, không cần JavaScript phía client). */
export default function Ring({ percent, size = 64, stroke = 7, color = '#5eead4', track = 'rgba(255,255,255,0.2)', label }: {
  percent: number; size?: number; stroke?: number; color?: string; track?: string; label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`Hoàn thành ${p}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * p) / 100} ${c}`} />
      </svg>
      <span className="absolute text-xs font-bold">{label ?? `${p}%`}</span>
    </span>
  );
}
