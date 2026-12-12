'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = [
    { href: '/dashboard', label: 'Dự án', match: ['/dashboard', '/projects'] },
    { href: '/my-tasks', label: 'Việc của tôi', match: ['/my-tasks', '/tasks'] },
    ...(isAdmin ? [{ href: '/admin', label: 'Quản trị', match: ['/admin'] }] : []),
  ];
  return (
    <>
      {items.map((it) => {
        const active = it.match.some((m) => path === m || path.startsWith(m + '/'));
        return (
          <Link key={it.href} href={it.href} aria-current={active ? 'page' : undefined}
            className={`rounded-full px-3 py-1.5 font-medium transition-colors ${active
              ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300'
              : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700/60'}`}>
            {it.label}
          </Link>
        );
      })}
    </>
  );
}
