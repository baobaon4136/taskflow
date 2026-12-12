import { requireUser } from '@/lib/auth';
import ProfileForms from '@/components/ProfileForms';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ searchParams }: { searchParams: { force?: string } }) {
  const user = await requireUser({ allowMustChange: true });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold">Hồ sơ cá nhân</h1>
      {user.mustChangePassword && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm text-amber-300">
          Quản trị viên đã đặt lại mật khẩu cho bạn. Hãy đặt mật khẩu mới (nhập mật khẩu tạm làm “mật khẩu hiện tại”) để tiếp tục sử dụng hệ thống.
        </div>
      )}
      <ProfileForms id={user.id} fullName={user.fullName} email={user.email} avatarFile={user.avatarFile} />
    </div>
  );
}
