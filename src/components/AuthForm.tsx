'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    if (res.ok) { router.push('/dashboard'); router.refresh(); return; }
    setError((await res.json()).error ?? 'Có lỗi xảy ra');
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card mx-auto mt-10 max-w-sm space-y-4">
      <h1 className="text-xl font-semibold">{mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}</h1>
      {mode === 'register' && (
        <div><label className="label">Họ và tên</label><input name="fullName" className="input" required /></div>
      )}
      <div><label className="label">Email</label><input name="email" type="email" className="input" required /></div>
      <div><label className="label">Mật khẩu</label><input name="password" type="password" className="input" required minLength={6} /></div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn w-full" disabled={busy}>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        {mode === 'login'
          ? <>Chưa có tài khoản? <Link href="/register" className="text-indigo-400">Đăng ký</Link></>
          : <>Đã có tài khoản? <Link href="/login" className="text-indigo-400">Đăng nhập</Link></>}
      </p>
    </form>
  );
}
