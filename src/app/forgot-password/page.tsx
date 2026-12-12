import Link from 'next/link';

export default function ForgotPassword() {
  return (
    <div className="card mx-auto mt-10 max-w-md space-y-3 p-6">
      <h1 className="text-xl font-semibold">Quên mật khẩu?</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Hệ thống không gửi email đặt lại mật khẩu. Hãy liên hệ <b>quản trị viên hệ thống (System Admin)</b>: họ sẽ đặt lại và cấp cho bạn một mật khẩu tạm.
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
        <li>Đăng nhập bằng mật khẩu tạm do quản trị viên cung cấp.</li>
        <li>Hệ thống sẽ tự chuyển bạn đến trang Hồ sơ cá nhân.</li>
        <li>Nhập mật khẩu tạm làm “mật khẩu hiện tại”, đặt mật khẩu mới rồi tiếp tục sử dụng.</li>
      </ol>
      <p className="text-xs text-slate-500 dark:text-slate-400">Nếu nhập sai mật khẩu 5 lần liên tiếp, tài khoản bị khoá tạm 15 phút.</p>
      <Link href="/login" className="btn">Về trang đăng nhập</Link>
    </div>
  );
}
