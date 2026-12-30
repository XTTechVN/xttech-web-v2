'use client';

// Trang chỉ cần đăng nhập; nút xóa doanh nghiệp tự kiểm quyền organization:delete trong DangerZone
import { DangerZone, PasswordForm } from '@/components/profile';

export default function ProfileSecurityPage() {
  return (
    <div className="flex flex-col gap-4">
      <PasswordForm />
      <DangerZone />
    </div>
  );
}
