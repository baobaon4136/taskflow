// Toàn bộ hình minh họa là SVG vẽ tay, nhúng thẳng vào mã nguồn: không cần tải ảnh, chạy offline vẫn đẹp.

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2dd4bf" /><stop offset="1" stopColor="#0ea5e9" /></linearGradient></defs>
      <rect width="32" height="32" rx="9" fill="url(#lg)" />
      <rect x="6" y="7" width="5" height="14" rx="2" fill="#fff" opacity=".95" />
      <rect x="13.5" y="7" width="5" height="18" rx="2" fill="#fff" />
      <rect x="21" y="7" width="5" height="10" rx="2" fill="#fff" opacity=".8" />
    </svg>
  );
}

/** Cảnh bảng Kanban đang kéo thẻ – dùng ở trang đăng nhập / đăng ký. */
export function HeroBoard({ className = '' }: { className?: string }) {
  const col = (x: number, label: string, dot: string) => (
    <g>
      <rect x={x} y={104} width={138} height={236} rx={14} fill="#1e293b" />
      <circle cx={x + 16} cy={124} r={5} fill={dot} />
      <text x={x + 28} y={128} fontSize={12} fontWeight={600} fill="#94a3b8">{label}</text>
    </g>
  );
  const card = (x: number, y: number, bar: string, w2 = 70) => (
    <g>
      <rect x={x} y={y} width={114} height={54} rx={10} fill="#334155" />
      <rect x={x} y={y + 10} width={4} height={34} rx={2} fill={bar} />
      <rect x={x + 16} y={y + 12} width={80} height={7} rx={3.5} fill="#cbd5e1" />
      <rect x={x + 16} y={y + 26} width={w2} height={6} rx={3} fill="#64748b" />
      <circle cx={x + 24} cy={y + 41} r={6} fill={bar} opacity={0.9} />
    </g>
  );
  return (
    <svg viewBox="0 0 560 420" style={{ overflow: 'visible' }} className={className} role="img" aria-label="Bảng Kanban đang kéo thả công việc">
      <circle cx={430} cy={90} r={110} fill="#2dd4bf" opacity={0.12} />
      <circle cx={90} cy={350} r={90} fill="#fbbf24" opacity={0.1} />
      <rect x={40} y={52} width={480} height={310} rx={24} fill="#273449" stroke="#3b4a63" strokeWidth={2} />
      <circle cx={68} cy={76} r={5} fill="#f43f5e" /><circle cx={86} cy={76} r={5} fill="#fbbf24" /><circle cx={104} cy={76} r={5} fill="#22c55e" />
      <rect x={160} y={68} width={200} height={16} rx={8} fill="#1e293b" />
      {col(60, 'Cần làm', '#94a3b8')}
      {col(211, 'Đang làm', '#60a5fa')}
      {col(362, 'Hoàn thành', '#34d399')}
      {card(72, 144, '#f43f5e')}
      {card(72, 208, '#fbbf24', 54)}
      {card(223, 144, '#60a5fa', 60)}
      {card(374, 144, '#34d399', 50)}
      {card(374, 208, '#34d399', 66)}
      <g stroke="#34d399" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M472 160l5 5 9-10" /><path d="M472 224l5 5 9-10" />
      </g>
      {/* thẻ đang được kéo */}
      <g className="float-y"><g transform="translate(236 226) rotate(7)">
        <rect x={6} y={8} width={114} height={54} rx={10} fill="#000" opacity={0.28} />
        <rect width={114} height={54} rx={10} fill="#475569" stroke="#2dd4bf" strokeWidth={2} />
        <rect x={0} y={10} width={4} height={34} rx={2} fill="#2dd4bf" />
        <rect x={16} y={12} width={78} height={7} rx={3.5} fill="#f1f5f9" />
        <rect x={16} y={26} width={58} height={6} rx={3} fill="#94a3b8" />
        <circle cx={24} cy={41} r={6} fill="#2dd4bf" />
        <path d="M96 38l0 18 5-4 4 9 4-2-4-9 7 0z" fill="#fff" stroke="#0f172a" strokeWidth={1.2} strokeLinejoin="round" />
      </g></g>
      {/* nhãn nổi */}
      <g className="float-y" style={{ animationDelay: '-2.5s' }}><g transform="translate(396 28) rotate(-4)">
        <rect width={116} height={30} rx={15} fill="#f43f5e" />
        <text x={58} y={20} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">⚠ Trễ hạn</text>
      </g></g>
      <g transform="translate(18 300)">
        <circle cx={34} cy={34} r={30} fill="#1e293b" stroke="#3b4a63" strokeWidth={2} />
        <circle cx={34} cy={34} r={22} fill="none" stroke="#334155" strokeWidth={7} />
        <circle cx={34} cy={34} r={22} fill="none" stroke="#2dd4bf" strokeWidth={7} strokeLinecap="round" strokeDasharray="104 138" transform="rotate(-90 34 34)" />
        <text x={34} y={39} textAnchor="middle" fontSize={13} fontWeight={700} fill="#e2e8f0">75%</text>
      </g>
      <g transform="translate(446 322)">
        <circle cx={0} cy={0} r={16} fill="#0ea5e9" stroke="#273449" strokeWidth={3} /><text x={0} y={5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">QL</text>
        <circle cx={26} cy={0} r={16} fill="#f59e0b" stroke="#273449" strokeWidth={3} /><text x={26} y={5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">TV</text>
        <circle cx={52} cy={0} r={16} fill="#8b5cf6" stroke="#273449" strokeWidth={3} /><text x={52} y={5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">LT</text>
      </g>
    </svg>
  );
}

/** Đỉnh núi có cờ – biểu tượng "đạt mục tiêu" cho banner trang Dự án. */
export function GoalArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 190" className={className} aria-hidden>
      <circle cx={285} cy={52} r={26} fill="#fbbf24" opacity={0.9} />
      <circle cx={285} cy={52} r={40} fill="#fbbf24" opacity={0.15} />
      <path d="M0 190V128l70-48 52 36 66-80 74 92 40-30 58 40v52z" fill="#0f766e" opacity={0.55} />
      <path d="M0 190v-38l60-34 56 30 72-50 70 62 50-24 52 28v26z" fill="#115e59" />
      <path d="M40 182c40-8 66-28 92-30s60 14 92-10 48-34 56-62" fill="none" stroke="#5eead4" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
      <g transform="translate(186 2) scale(0.65)">
        <rect x={0} y={0} width={3} height={52} rx={1.5} fill="#e2e8f0" />
        <path d="M3 2h30l-8 9 8 9H3z" fill="#f43f5e" />
      </g>
      <g fill="#e2e8f0" opacity={0.7}>
        <circle cx={40} cy={30} r={1.8} /><circle cx={90} cy={18} r={1.4} /><circle cx={150} cy={36} r={1.6} /><circle cx={210} cy={14} r={1.3} />
      </g>
    </svg>
  );
}

export function EmptyColumn({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 84" className={className} aria-hidden>
      <rect x={14} y={8} width={92} height={50} rx={10} fill="none" stroke="#64748b" strokeWidth={2} strokeDasharray="6 6" />
      <rect x={28} y={22} width={44} height={6} rx={3} fill="#64748b" opacity={0.5} />
      <rect x={28} y={34} width={30} height={5} rx={2.5} fill="#64748b" opacity={0.35} />
      <path d="M60 64v14m0 0l-6-6m6 6l6-6" fill="none" stroke="#2dd4bf" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyProjects({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden>
      <ellipse cx={110} cy={132} rx={80} ry={10} fill="#000" opacity={0.15} />
      <path d="M36 50a10 10 0 0 1 10-10h38l12 14h78a10 10 0 0 1 10 10v54a10 10 0 0 1-10 10H46a10 10 0 0 1-10-10z" fill="#0f766e" />
      <path d="M36 66a10 10 0 0 1 10-10h128a10 10 0 0 1 10 10v50a10 10 0 0 1-10 10H46a10 10 0 0 1-10-10z" fill="#14b8a6" />
      <circle cx={110} cy={92} r={20} fill="#0f172a" opacity={0.25} />
      <path d="M110 82v20M100 92h20" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <circle cx={178} cy={30} r={6} fill="#fbbf24" /><circle cx={30} cy={28} r={4} fill="#f43f5e" /><circle cx={196} cy={74} r={3} fill="#38bdf8" />
    </svg>
  );
}

const COVERS: [string, string, string][] = [
  ['#0f766e', '#0ea5e9', '#5eead4'], ['#6d28d9', '#db2777', '#f0abfc'], ['#b45309', '#e11d48', '#fde68a'],
  ['#1d4ed8', '#0891b2', '#93c5fd'], ['#15803d', '#0d9488', '#bbf7d0'], ['#be185d', '#7c3aed', '#fbcfe8'],
];

/** Ảnh bìa tự sinh cho từng dự án: mỗi dự án một màu và một bố cục hình tròn/sóng khác nhau. */
export function ProjectCover({ seed, className = '' }: { seed: number; className?: string }) {
  const [a, b, c] = COVERS[seed % COVERS.length];
  const r1 = 20 + ((seed * 37) % 60), r2 = 14 + ((seed * 53) % 40);
  const x1 = 40 + ((seed * 71) % 120), x2 = 220 + ((seed * 29) % 140);
  return (
    <svg viewBox="0 0 400 112" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><linearGradient id={`cv${seed}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width={400} height={112} fill={`url(#cv${seed})`} />
      <circle cx={x1} cy={30} r={r1} fill={c} opacity={0.22} />
      <circle cx={x2} cy={78} r={r2} fill="#fff" opacity={0.16} />
      <circle cx={x2 + 60} cy={24} r={8} fill="#fff" opacity={0.5} />
      <path d="M0 86c50-24 90 18 150-2s100-26 160-6 60 6 90-4v38H0z" fill="#0f172a" opacity={0.28} />
      <path d="M0 98c60-18 110 12 170-4s120-14 230 2v20H0z" fill="#0f172a" opacity={0.2} />
    </svg>
  );
}
