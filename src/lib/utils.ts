import type { Status } from './types';

export function todayStr(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Task trễ hạn: chưa Done và deadline đã qua. */
export function isOverdue(status: Status, dueDate: string | null): boolean {
  return status !== 'Done' && !!dueDate && dueDate < todayStr();
}

export const PRIORITY_STYLE: Record<string, string> = {
  High: 'bg-red-500/15 text-red-400',
  Medium: 'bg-amber-500/15 text-amber-400',
  Low: 'bg-emerald-500/15 text-emerald-400',
};
