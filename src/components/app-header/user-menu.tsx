'use client';

import { usePathname } from 'next/navigation';
import { Avatar } from '@/components';
import { usePageTransition } from '@/contexts';
import { useAuthStore } from '@/stores';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils';

const PROFILE_PATH = '/app/profile';

// Avatar người dùng trên thanh đầu; bấm vào mở trang thông tin cá nhân
export function UserMenu() {
  const { user } = useAuthStore();
  const path = usePathname();
  const { navigateTo } = usePageTransition();

  const displayName = user?.fullName || user?.username || 'Thành viên';
  const avatarUrl = user?.avatar ? `${getFileUrl(user.avatar)}${user.updatedAt ? `?v=${encodeURIComponent(user.updatedAt)}` : ''}` : undefined;
  const active = path === PROFILE_PATH;

  return (
    <button
      type="button"
      onClick={() => navigateTo(PROFILE_PATH)}
      aria-label={`Thông tin cá nhân: ${displayName}`}
      title={displayName}
      aria-current={active ? 'page' : undefined}
      className={cn('flex flex-none cursor-pointer rounded-full transition hover:ring-2 hover:ring-slate-200', active && 'ring-2 ring-primary/30')}
    >
      <Avatar src={avatarUrl} name={displayName} size="sm" />
    </button>
  );
}
