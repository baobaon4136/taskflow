'use client';

export default function PrintButton() {
  return <button onClick={() => window.print()} className="btn print:hidden">🖨 In / Lưu thành PDF</button>;
}
