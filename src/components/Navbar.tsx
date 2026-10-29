import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import ThemeToggle from './ThemeToggle';
import LogoutButton from './LogoutButton';

export default async function Navbar() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-600/50 dark:bg-surface/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/dashboard" className="text-lg font-bold text-indigo-500">TaskFlow</Link>
        <nav className="flex items-center gap-3 text-sm">
          {user && (
            <>
              <Link href="/dashboard" className="hover:text-indigo-400">Dự án</Link>
              {user.systemRole === 'Admin' && <Link href="/admin" className="hover:text-indigo-400">Quản trị</Link>}
              <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">{user.fullName}</span>
              <LogoutButton />
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
