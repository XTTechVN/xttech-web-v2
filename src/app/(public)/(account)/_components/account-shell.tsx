'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
import { AccountAside } from './account-aside';
import { AccountBackdrop } from './account-backdrop';
import { AccountBrand } from './account-brand';

// Thẻ kính của các trang trước đăng nhập. Từ 1024px có vách chéo: ở /signin nằm bên phải, các trang còn lại nằm bên trái.
export const AccountShell = ({ children }: { children: React.ReactNode }) => {
  const isSignin = usePathname().startsWith('/signin');

  return (
    <main className="font-body relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-hero-bg-from px-4 py-8 text-white">
      <AccountBackdrop />
      <AccountBrand className="relative flex lg:hidden" />

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/20 bg-hero-bg-from/55 shadow-2xl shadow-black/40 backdrop-blur-xl lg:flex lg:min-h-[680px] lg:max-w-5xl">
        <div aria-hidden="true" className="account-sheet hidden lg:block" data-side={isSignin ? 'right' : 'left'}>
          <div className="account-sheet-fill absolute inset-0 bg-linear-to-br from-white/20 to-white/8" />
          <svg viewBox="0 0 107 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d="M0 0 L7 100 M100 0 L107 100" stroke="#fff" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        <AccountAside
          active={!isSignin}
          side="left"
          title="Chào mừng đến với XTTECH"
          description="Quản lý sản xuất, kho hàng và chất lượng sản phẩm trên một hệ thống duy nhất."
          hint="Đã có tài khoản?"
          action={{ href: '/signin', label: 'Đăng nhập' }}
        />
        <AccountAside
          active={isSignin}
          side="right"
          title="Nền tảng quản lý nội bộ dành cho doanh nghiệp"
          description="Quản lý sản xuất, kho hàng và chất lượng sản phẩm trong thời gian thực, trên một hệ thống duy nhất."
          hint="Doanh nghiệp chưa có tài khoản?"
          action={{ href: '/register', label: 'Đăng ký' }}
        />

        <section
          className={cn(
            'relative flex flex-col justify-center gap-6 p-6 sm:p-10 lg:w-1/2 lg:py-10',
            isSignin ? 'lg:pl-14 lg:pr-10' : 'lg:ml-auto lg:pl-12 lg:pr-10',
          )}
        >
          {children}
          <p className="text-center text-sm text-white/75 lg:hidden">
            {isSignin ? 'Doanh nghiệp chưa có tài khoản? ' : 'Đã có tài khoản? '}
            <Link href={isSignin ? '/register' : '/signin'} className="font-medium text-white underline underline-offset-4">
              {isSignin ? 'Đăng ký' : 'Đăng nhập'}
            </Link>
          </p>
          <Link href="/privacy-policy" className="text-center text-sm text-white/75 underline underline-offset-4">
            Chính sách bảo mật
          </Link>
        </section>
      </div>
    </main>
  );
};
