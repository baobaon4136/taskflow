import { NextResponse } from 'next/server';
import { isProjectArchived } from '@/data/projects';

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const ok = (data: unknown = { ok: true }) => NextResponse.json(data);

/** '' / null -> null ; đúng định dạng YYYY-MM-DD -> chuỗi ; sai định dạng -> undefined */
export const dateOrNull = (v: unknown): string | null | undefined => {
  if (v === '' || v === null || v === undefined) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : undefined;
};

/** Chuyển giá trị bất kỳ thành mảng số nguyên (dùng cho danh sách mã nhãn, mã người dùng…). */
export const idList = (v: unknown): number[] => (Array.isArray(v) ? v : []).map(Number).filter(Number.isInteger);

/** Dự án đã lưu trữ là chỉ đọc: trả về phản hồi lỗi 423 nếu đang bị khoá, ngược lại null. */
export async function lockedFail(projectId: number) {
  return (await isProjectArchived(projectId))
    ? fail('Dự án đã được lưu trữ (chỉ đọc). Hãy khôi phục dự án để chỉnh sửa.', 423) : null;
}
