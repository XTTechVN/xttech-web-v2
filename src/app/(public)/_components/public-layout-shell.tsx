'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useIsIosApp } from '@/hooks/use-is-ios-app';
import { Header } from './header';
import { Footer } from './footer';
import { FloatingContactDock } from './floating-contact-dock';
import { HeroLiveSocialProof } from './hero';
import { HeroSectionDots } from './hero/hero-section-dots';

interface PublicLayoutShellProps {
  children: React.ReactNode;
}

const isPortalRoute = (pathname: string | null): boolean => {
  if (!pathname) return false;
  return (
    pathname === '/' ||
    pathname.startsWith('/introduce') ||
    pathname.startsWith('/pricing') ||
    pathname.startsWith('/news') ||
    pathname.startsWith('/privacy-policy') ||
    pathname.startsWith('/terms-of-service') ||
    pathname.startsWith('/refund-policy')
  );
};

// Thứ tự vị trí ngang của các trang tương ứng với thứ tự tab trên Header
const getRouteOrderIndex = (pathname: string | null): number => {
  if (!pathname || pathname === '/') return 0;
  if (pathname.startsWith('/introduce')) return 1;
  if (pathname.startsWith('/pricing')) return 2;
  if (pathname.startsWith('/news')) return 3;
  if (pathname.startsWith('/privacy-policy')) return 4;
  if (pathname.startsWith('/terms-of-service')) return 5;
  if (pathname.startsWith('/refund-policy')) return 6;
  return 0;
};

export const PublicLayoutShell = ({ children }: PublicLayoutShellProps) => {
  const pathname = usePathname();
  const mainRef = useRef<HTMLDivElement | null>(null);
  const prevPathRef = useRef<string | null>(pathname);
  const prevIndexRef = useRef<number>(getRouteOrderIndex(pathname));

  const isPortal = isPortalRoute(pathname);

  // App iOS: trang giới thiệu, bảng giá, tin tức đưa về app; chỉ còn hai trang pháp lý, không header/footer
  const router = useRouter();
  const isIos = useIsIosApp();
  const isLegal = !!pathname && (pathname.startsWith('/privacy-policy') || pathname.startsWith('/terms-of-service'));
  const isBlocked = isIos && isPortal && !isLegal;

  useEffect(() => {
    if (isBlocked) router.replace('/app/dashboard');
  }, [isBlocked, router]);

  // Chạy đồng bộ trước khi trình duyệt vẽ (pre-paint) bằng Web Animations API GPU
  // Không dùng key={pathname} và không hạ opacity về 0 để triệt tiêu 100% hiện tượng nháy trắng
  useLayoutEffect(() => {
    if (prevPathRef.current === pathname) return;

    const currentIndex = getRouteOrderIndex(pathname);
    const direction = currentIndex >= prevIndexRef.current ? 1 : -1;

    prevPathRef.current = pathname;
    prevIndexRef.current = currentIndex;

    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    const el = mainRef.current;
    if (!el || typeof el.animate !== 'function') return;

    const animation = el.animate(
      [
        {
          transform: `translate3d(${direction * 28}px, 0, 0)`,
          opacity: 0.92,
        },
        {
          transform: 'translate3d(0, 0, 0)',
          opacity: 1,
        },
      ],
      {
        duration: 380,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );

    return () => animation.cancel();
  }, [pathname]);

  if (!isPortal) {
    return <>{children}</>;
  }

  if (isBlocked) return null;

  if (isIos) {
    return (
      <div className="min-h-screen bg-white font-sans text-gray-900">
        <div className="border-b border-slate-200 bg-white px-4 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            className="flex h-11 items-center gap-2 text-sm font-medium text-slate-700"
            onClick={() => (window.history.length > 1 ? router.back() : router.replace('/app/dashboard'))}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Quay lại
          </button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white font-sans text-gray-900 selection:bg-primary/15 selection:text-primary">
      <Header />
      <div ref={mainRef} className="flex-1 will-change-transform">
        {children}
      </div>
      {!pathname?.startsWith('/news') && <Footer />}
      <FloatingContactDock />
      {pathname === '/' && <HeroLiveSocialProof />}
      {pathname === '/' && <HeroSectionDots />}
    </div>
  );
};
