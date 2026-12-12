// Nhắc tên trong bình luận: gõ @Họ Tên của thành viên (không phân biệt hoa thường và dấu)
export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function findMentions(text: string, members: { userId: number; fullName: string }[]): number[] {
  const t = norm(text);
  const hit = members.filter((m) => new RegExp('@' + esc(norm(m.fullName)) + '(?![\\p{L}\\p{N}])', 'iu').test(t));
  // "@Lan Anh" khớp cả "Lan" lẫn "Lan Anh": giữ tên dài nhất
  return hit
    .filter((m) => !hit.some((o) => o !== m && norm(o.fullName).startsWith(norm(m.fullName) + ' ')))
    .map((m) => m.userId);
}
