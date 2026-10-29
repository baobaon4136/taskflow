'use client';

export default function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  }
  return <button onClick={toggle} className="btn-ghost" aria-label="Đổi giao diện sáng/tối">🌓</button>;
}
