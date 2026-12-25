'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { LayoutGroup } from 'motion/react';
import { getPlatformOrganizations } from '@/actions';
import { useAuthStore, useMeStore } from '@/stores';
import { getFileUrl } from '@/utils/string';
import { PlatformSidebar, type SidebarProps } from './_components/shell/platform-sidebar';
import { PlatformTopbar } from './_components/shell/platform-topbar';
import { PLATFORM_NAV } from './_constants/platform.constants';
import { orgStats } from './_utils/org-stats';
import './_components/platform.css';

// Mục đang mở: khớp tiền tố; /platform chỉ khớp chính nó
const activeOf = (path: string) => (path === '/platform' ? '/platform' : PLATFORM_NAV.find((i) => i.href !== '/platform' && path.startsWith(i.href))?.href);

// Khu riêng của quản trị nền tảng. Người không phải quản trị nền tảng bị đưa về /app.
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const me = useMeStore((s) => s.me);
  const status = useMeStore((s) => s.status);
  const fullName = useAuthStore((s) => s.user?.fullName);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Menu mở đầu ở dạng thu gọn rồi tự bung ra
  const [collapsed, setCollapsed] = useState(true);
  const expandTimer = useRef<number>(undefined);
  const [now] = useState(() => Date.now());
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations, enabled: status === 'ready' && !!me?.isPlatformAdmin });
  const stats = orgs.data ? orgStats(orgs.data, now) : null;

  useEffect(() => {
    expandTimer.current = window.setTimeout(() => setCollapsed(false), 1500);
    return () => window.clearTimeout(expandTimer.current);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  useEffect(() => {
    useMeStore.getState().load();
  }, []);

  const denied = status === 'ready' && !me?.isPlatformAdmin;
  useEffect(() => {
    if (denied) router.replace('/app/dashboard');
  }, [denied, router]);

  const logout = async () => {
    await useAuthStore.getState().signout();
    useMeStore.getState().clear();
    window.location.replace('/signin');
  };

  if (status !== 'ready' || denied) {
    return (
      <div className="flex h-dvh items-center justify-center bg-white" aria-busy="true">
        {status === 'error' ? (
          <p className="text-sm text-slate-500">Không tải được dữ liệu. Tải lại trang để thử lại.</p>
        ) : (
          <div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-primary" />
        )}
      </div>
    );
  }

  const sidebar: Omit<SidebarProps, 'collapsed' | 'onToggle'> = {
    active: activeOf(path),
    trialEnding: stats?.trialEnding.length ?? 0,
    paid: stats ? { count: stats.paid, total: stats.total, percent: stats.paidPercent } : undefined,
    onNavigate: () => setMobileOpen(false),
  };

  return (
    <div className="pf pf-frame relative flex h-dvh w-screen overflow-hidden md:py-2 md:pr-2">
      <div className="pf-slide hidden md:block">
        <LayoutGroup id="platform-desktop">
          <PlatformSidebar
            {...sidebar}
            collapsed={collapsed}
            onToggle={() => {
              window.clearTimeout(expandTimer.current);
              setCollapsed((c) => !c);
            }}
          />
        </LayoutGroup>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Lớp nền phủ toàn màn hình, sidebar đè lên trên */}
          <button type="button" aria-label="Đóng menu" tabIndex={-1} onClick={() => setMobileOpen(false)} className="pf-fade absolute inset-0 bg-slate-900/40" />
          <div className="pf-slide pf-frame relative h-full w-fit">
            <LayoutGroup id="platform-mobile">
              <PlatformSidebar {...sidebar} drawer collapsed={false} onToggle={() => setMobileOpen(false)} />
            </LayoutGroup>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white md:rounded-block">
        <PlatformTopbar
          onMenu={() => setMobileOpen(true)}
          userName={fullName || me?.user.username || ''}
          email={me?.user.email ?? ''}
          avatar={me?.user.avatar ? getFileUrl(me.user.avatar) : undefined}
          onLogout={logout}
        />
        <div data-scroll-root className="flex-1 overflow-y-auto font-body [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
          {/* Khoá theo trang (không theo tab con) để hiệu ứng chỉ chạy khi đổi trang */}
          <div key={path.split('/').slice(0, 4).join('/')} className="pf-page">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
