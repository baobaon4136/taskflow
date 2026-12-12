'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HeroBoard } from './illustrations';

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
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      router.push(body.mustChange ? '/profile?force=1' : '/dashboard'); router.refresh(); return;
    }
    setError((await res.json()).error ?? 'Có lỗi xảy ra');
    setBusy(false);
  }

  return (
    <div className="mx-auto mt-2 grid max-w-5xl items-center gap-10 md:grid-cols-[1.15fr_1fr]">
      <div className="hidden md:block">
        <h2 className="text-4xl font-bold leading-tight">Biết rõ ai đang làm gì, đến khi nào.</h2>
        <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">
          TaskFlow gom dự án, công việc và tiến độ của cả nhóm vào một bảng Kanban: kéo thẻ để cập nhật, thẻ trễ hạn tự đổi sang màu đỏ.
        </p>
        <HeroBoard className="mt-4 w-full max-w-xl" />
      </div>
    <form onSubmit={submit} className="card glow mx-auto w-full max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-semibold">{mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}</h1>
      {mode === 'register' && (
        <div><label className="label">Họ và tên</label><input name="fullName" className="input" required /></div>
      )}
      <div><label className="label">Email</label><input name="email" type="email" className="input" required /></div>
      <div><label className="label">Mật khẩu</label><input name="password" type="password" className="input" required minLength={6} /></div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn w-full" disabled={busy}>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
      {mode === 'login' && <p className="text-center text-sm"><Link href="/forgot-password" className="text-teal-400 hover:underline">Quên mật khẩu?</Link></p>}
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        {mode === 'login'
          ? <>Chưa có tài khoản? <Link href="/register" className="text-teal-400">Đăng ký</Link></>
          : <>Đã có tài khoản? <Link href="/login" className="text-teal-400">Đăng nhập</Link></>}
      </p>
    </form>
    </div>
  );
}
