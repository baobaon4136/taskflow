import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import ThemeToggle from './ThemeToggle';
import LogoutButton from './LogoutButton';
import NotificationBell from './NotificationBell';
import NavLinks from './NavLinks';
import Avatar from './Avatar';
import { Logo } from './illustrations';

export default async function Navbar() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/75 backdrop-blur-md print:hidden dark:border-slate-600/40 dark:bg-surface/75">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold"><Logo /><span>Task<span className="text-teal-400">Flow</span></span></Link>
        <nav className="flex items-center gap-1.5 text-sm sm:gap-2">
          {user && (
            <>
              <NavLinks isAdmin={user.systemRole === 'Admin'} />
              <form action="/search" method="get" className="hidden md:block">
                <input name="q" type="search" placeholder="Tìm công việc…" aria-label="Tìm công việc" className="input !w-48 !rounded-full !py-1.5" />
              </form>
              <NotificationBell />
              <Link href="/profile" title="Hồ sơ cá nhân" className="hidden items-center gap-2 sm:flex"><Avatar name={user.fullName} size={30} src={user.avatarFile ? `/api/users/${user.id}/avatar?v=${user.avatarFile}` : null} /><span className="text-slate-600 hover:text-teal-400 dark:text-slate-300">{user.fullName}</span></Link>
              <LogoutButton />
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
