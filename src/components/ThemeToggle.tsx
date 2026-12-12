'use client';

export default function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  }
  return (
    <button onClick={toggle} className="btn-ghost !rounded-full !px-2.5" aria-label="Đổi giao diện sáng/tối" title="Đổi giao diện sáng/tối">
      <span className="dark:hidden" aria-hidden>🌙</span>
      <span className="hidden dark:inline" aria-hidden>☀️</span>
    </button>
  );
}
