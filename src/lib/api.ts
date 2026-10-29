import { NextResponse } from 'next/server';

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const ok = (data: unknown = { ok: true }) => NextResponse.json(data);

/** '' / null -> null ; đúng định dạng YYYY-MM-DD -> chuỗi ; sai định dạng -> undefined */
export const dateOrNull = (v: unknown): string | null | undefined => {
  if (v === '' || v === null || v === undefined) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : undefined;
};
