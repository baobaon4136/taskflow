'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Gọi API JSON, hiển thị lỗi, refresh lại dữ liệu SSR khi thành công. */
export function useApi() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body?: unknown): Promise<boolean> {
    setBusy(true); setError('');
    const res = await fetch(url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) { setError((await res.json().catch(() => ({}))).error ?? 'Có lỗi xảy ra'); return false; }
    router.refresh();
    return true;
  }
  return { call, error, busy };
}
