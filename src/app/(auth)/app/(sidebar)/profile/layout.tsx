'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button, PageHeading } from '@/components-remake';
import { InstallContext, ProfileMenu, useInstallApp, useMyProfile } from '@/components/profile';
import { cn } from '@/utils/cn';

const ROOT = '/app/profile';
const TITLES: Record<string, string> = {
  [`${ROOT}/info`]: 'Hồ sơ cá nhân',
  [`${ROOT}/edit`]: 'Sửa hồ sơ',
  [`${ROOT}/security`]: 'Mật khẩu & Bảo mật',
  [`${ROOT}/install`]: 'Cài đặt ứng dụng',
};

// Thông tin của chính người dùng: ai cũng vào được; API /me/profile chỉ trả và chỉ sửa hồ sơ của người gọi.
// Dưới 1024px: danh sách mục và từng trang con là các màn riêng. Từ 1024px: danh sách bên trái, trang con bên phải.
export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isRoot = path === ROOT;
  const install = useInstallApp();
  const { data, isLoading, isError, refetch } = useMyProfile();

  // Vùng cuộn nằm trong layout app: mỗi trang con mở từ đầu, không để Next cuộn qua mất nút quay lại
  useEffect(() => {
    document.querySelector('[data-scroll-root]')?.scrollTo(0, 0);
  }, [path]);

  return (
    <div className="mx-auto max-w-[1120px] p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading">
      <PageHeading title="Thông tin cá nhân" description="Hồ sơ, bảo mật tài khoản và ứng dụng của bạn." className={cn(!isRoot && 'hidden lg:flex')} />
      {!isRoot && (
        <div className="mb-3 flex items-center gap-1 lg:hidden">
          <Link href={ROOT} aria-label="Quay lại" className="-ml-2 grid size-11 flex-none place-items-center rounded-control text-slate-600 active:bg-slate-100">
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <h1 className="truncate text-lg font-semibold text-slate-900">{TITLES[path]}</h1>
        </div>
      )}

      {isLoading && <div className="h-64 animate-pulse rounded-block bg-slate-100" aria-label="Đang tải" />}
      {isError && (
        <div className="rounded-block border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm text-slate-700">Không tải được thông tin cá nhân.</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Thử lại
          </Button>
        </div>
      )}

      {data && (
        <InstallContext value={install}>
          <div className="lg:grid lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start lg:gap-6">
            <div className={cn(!isRoot && 'hidden lg:block')}>
              <ProfileMenu user={data} />
            </div>
            <div className={cn('min-w-0', isRoot && 'hidden lg:block')}>{children}</div>
          </div>
        </InstallContext>
      )}
    </div>
  );
}
