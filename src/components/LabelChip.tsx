import type { LabelRef } from '@/lib/types';

export default function LabelChip({ label }: { label: Pick<LabelRef, 'name' | 'color'> }) {
  return (
    <span className="inline-flex max-w-[9rem] items-center truncate rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ background: label.color + '26', color: label.color, border: `1px solid ${label.color}55` }}>
      {label.name}
    </span>
  );
}
