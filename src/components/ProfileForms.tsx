'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import { useApi } from './useApi';

interface Props { id: number; fullName: string; email: string; avatarFile: string | null }

export default function ProfileForms({ id, fullName, email, avatarFile }: Props) {
  const router = useRouter();
  const name = useApi();
  const pw = useApi();
  const [ok, setOk] = useState('');
  const [avatarErr, setAvatarErr] = useState('');
  const [busy, setBusy] = useState(false);
  const src = avatarFile ? `/api/users/${id}/avatar?v=${avatarFile}` : null;

  async function saveName(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOk('');
    if (await name.call('/api/profile', 'PATCH', { fullName: new FormData(e.currentTarget).get('fullName') })) setOk('Đã lưu họ tên.');
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setOk('');
    if (fd.get('next') !== fd.get('again')) { alert('Mật khẩu nhập lại không khớp'); return; }
    if (await pw.call('/api/profile/password', 'POST', { current: fd.get('current'), next: fd.get('next') })) {
      form.reset();
      router.push('/dashboard');
    }
  }

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setAvatarErr('');
    const res = await fetch('/api/profile/avatar', { method: 'POST', body: new FormData(form) });
    setBusy(false);
    if (!res.ok) return setAvatarErr((await res.json().catch(() => ({}))).error ?? 'Tải ảnh thất bại');
    form.reset(); router.refresh();
  }

  async function removeAvatar() {
    setBusy(true);
    await fetch('/api/profile/avatar', { method: 'DELETE' });
    setBusy(false); router.refresh();
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card space-y-4">
        <h2 className="font-semibold">Ảnh đại diện</h2>
        <div className="flex items-center gap-4">
          <Avatar name={fullName} size={72} src={src} />
          <div className="text-sm text-slate-500 dark:text-slate-400">PNG, JPG hoặc WebP, tối đa 1MB.<br />Ảnh hiện ở thanh trên cùng và trang hồ sơ.</div>
        </div>
        <form onSubmit={upload} className="flex flex-wrap items-center gap-2">
          <input type="file" name="file" accept="image/png,image/jpeg,image/webp" required className="text-sm" />
          <button className="btn" disabled={busy}>Tải lên</button>
          {src && <button type="button" className="btn-ghost" disabled={busy} onClick={removeAvatar}>Xoá ảnh</button>}
        </form>
        {avatarErr && <p className="text-sm text-red-400">{avatarErr}</p>}
      </div>

      <form onSubmit={saveName} className="card space-y-3">
        <h2 className="font-semibold">Thông tin cá nhân</h2>
        <div><label className="label">Email (không đổi được)</label><input className="input" value={email} disabled readOnly /></div>
        <div><label className="label">Họ và tên</label><input name="fullName" className="input" defaultValue={fullName} required minLength={2} maxLength={100} /></div>
        {name.error && <p className="text-sm text-red-400">{name.error}</p>}
        {ok && <p className="text-sm text-emerald-400">{ok}</p>}
        <button className="btn" disabled={name.busy}>Lưu</button>
      </form>

      <form onSubmit={changePassword} className="card space-y-3 md:col-span-2">
        <h2 className="font-semibold">Đổi mật khẩu</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <div><label className="label">Mật khẩu hiện tại</label><input name="current" type="password" className="input" required autoComplete="current-password" /></div>
          <div><label className="label">Mật khẩu mới (≥ 6 ký tự)</label><input name="next" type="password" className="input" required minLength={6} autoComplete="new-password" /></div>
          <div><label className="label">Nhập lại mật khẩu mới</label><input name="again" type="password" className="input" required minLength={6} autoComplete="new-password" /></div>
        </div>
        {pw.error && <p className="text-sm text-red-400">{pw.error}</p>}
        <button className="btn" disabled={pw.busy}>Đổi mật khẩu</button>
      </form>
    </div>
  );
}
