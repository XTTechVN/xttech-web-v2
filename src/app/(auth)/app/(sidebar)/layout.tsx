'use client';

// React
import React from 'react';

// Next.js
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, PanelLeft } from 'lucide-react';

// Components
import { ChatButton, HeaderSearch, NotificationBell, Sidebar, SidebarItemProps, SidebarMenuButton, SupportButton, UserMenu, XTLogo } from '@/components';

// Hooks & Actions
import { useLocationTracker, useMediaQuery, useMyTodayAttendance } from '@/hooks';
import { MobileBottomNav } from '@/components/mobile-bottom-nav';
import { MiniChatDock } from '@/components/chat-mini';
import { useMiniChatStore } from '@/stores/useMiniChatStore';

// Config
import { getSidebarSections, getActiveItemId, isRouteAllowed, DEV_TOOLS } from '@/config';
import { useCan } from '@/hooks';
import { AccessDenied } from '@/components/access-denied';
import { AssistantLauncher } from '@/components/assistant';
import { AttendanceGate } from '@/components/attendance-gate';
import { RowHighlighter } from '@/components/row-highlighter';
import { TrialWelcomeOverlay } from '@/components/trial-welcome';
import { ModuleTour, useTourSteps } from '@/components/module-tour';
import { PageSkeleton, usePageReveal } from '@/components/page-skeleton';
import dynamic from 'next/dynamic';

// Sidebar thu gọn thành thanh icon (desktop), nhớ theo trình duyệt
const RAIL_KEY = 'xt-sidebar-rail';
const RAIL_EVENT = 'xt-sidebar-rail-change';
const subscribeRail = (cb: () => void) => {
  window.addEventListener(RAIL_EVENT, cb);
  return () => window.removeEventListener(RAIL_EVENT, cb);
};
const readRail = () => {
  try {
    return localStorage.getItem(RAIL_KEY) === '1';
  } catch {
    return false;
  }
};
const toggleRail = () => {
  try {
    localStorage.setItem(RAIL_KEY, readRail() ? '0' : '1');
  } catch {
    /* không lưu được thì bỏ qua */
  }
  window.dispatchEvent(new Event(RAIL_EVENT));
};

// Chỉ dev (NEXT_PUBLIC_DEV_TOOLS=true): cột phải để chọn tài khoản mock và bật/tắt quyền; bản production không nạp
const DevPermissionPanel = DEV_TOOLS ? dynamic(() => import('@/components/dev').then((m) => m.DevPermissionPanel), { ssr: false }) : null;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Chỉ tự động thu thập GPS và gửi ping định kỳ khi nhân viên ĐÃ CHECK-IN và CHƯA CHECK-OUT (đang trong ca làm)
  const { isWorkingShift, isSuccess: isShiftStatusResolved } = useMyTodayAttendance();
  useLocationTracker({ enabled: isWorkingShift, isStatusResolved: isShiftStatusResolved, intervalMs: 60000 });

  const path = usePathname();
  const rail = React.useSyncExternalStore(subscribeRail, readRail, () => false);

  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const openMiniChat = useMiniChatStore((s) => s.open);
  const activeMenu = path.startsWith('/app/profile') ? 'profile' : getActiveItemId(path);

  const { access, isReady, isPending } = useCan();

  // Điện thoại, trang Tổng quan: APEX và Tin nhắn chuyển xuống thanh dưới
  const isMobile = useMediaQuery({ breakpoint: '767px' });
  const showBottomNav = Boolean(isMobile) && path === '/app/dashboard';
  const [apexSlot, setApexSlot] = React.useState<HTMLDivElement | null>(null);

  // Menu theo quyền từ /me; chưa tải xong thì chưa hiện mục nào (ẩn trước, hiện sau)
  const filteredSections = React.useMemo(() => (isReady ? getSidebarSections(access) : []), [access, isReady]);
  const denied = isReady && !isRouteAllowed(path, access);
  // Tour giới thiệu module: nở sidebar đang thu gọn và mở nhóm đang được giới thiệu
  const tour = useTourSteps(filteredSections);

  // Đường dẫn trên thanh đầu: nhóm menu › mục đang mở (trang không thuộc menu thì chỉ hiện tên mục nếu có)
  const crumbSection = filteredSections.find((sec) => sec.items.some((i) => i.id === activeMenu));
  const crumbItem = crumbSection?.items.find((i) => i.id === activeMenu);
  const crumb = crumbItem ? { group: crumbSection?.title !== crumbItem.label ? crumbSection?.title : undefined, label: crumbItem.label } : null;

  // Bấm menu là hiện khung xương của trang đích ngay; có dữ liệu thì các khối hiện dần
  const router = useRouter();
  const { contentRef, pageRef, coverPath, arrived, startReveal } = usePageReveal(path);
  const go = (href: string) => {
    const to = href.split('?')[0];
    if (to !== path) startReveal(to);
    router.push(href);
  };

  const sidebarConfig = {
    brand: {
      name: 'XTTECH',
      logo: <XTLogo variant="solid" className="size-9 text-white" />,
      onClick: () => go('/app/dashboard'),
    },
    sections: filteredSections,
    onItemSelect: (item: SidebarItemProps) => {
      if (item.href) {
        go(item.href);
      }
    },
    onItemSelectMobile: (item: SidebarItemProps) => {
      if (item.href) {
        go(item.href);
      }
      setIsMobileOpen(false);
    },
  };

  return (
    // h-dvh chứ không h-screen: trong app iOS (contentInset 'always') 100vh tính cả vùng tai thỏ nên đáy trang bị đẩy ra ngoài màn hình
    <div className="pf-frame relative flex h-dvh w-screen overflow-hidden md:py-2">
      {/* 1. Sidebar hiển thị trên Desktop */}
      <Sidebar
        variant="brand"
        notch
        rail={rail && !tour.isOpen}
        forceOpenGroup={tour.current?.section.title}
        className="hidden md:flex h-full shrink-0"
        activeId={activeMenu}
        brand={sidebarConfig.brand}
        sections={sidebarConfig.sections}
        onItemSelect={sidebarConfig.onItemSelect}
      />

      {/* 2. Sidebar Drawer trên Mobile */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300" onClick={() => setIsMobileOpen(false)} />
          <Sidebar
            variant="brand"
            className="pf-frame relative z-10 h-full w-72 shadow-2xl animate-in slide-in-from-left duration-300"
            activeId={activeMenu}
            brand={sidebarConfig.brand}
            sections={sidebarConfig.sections}
            onItemSelect={sidebarConfig.onItemSelectMobile}
          />
        </div>
      )}

      {/* 3. Vùng nội dung chính */}
      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-white md:mr-2 md:rounded-2xl">
        <header className="flex h-14 flex-none items-center gap-2 px-4">
          {/* Kéo nút menu sát mép để icon thẳng hàng với avatar bên phải (cùng cách mép 16px) */}
          <div className="-ml-2 md:hidden">
            <SidebarMenuButton onClick={() => setIsMobileOpen(true)} />
          </div>
          <button
            type="button"
            aria-label={rail ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-pressed={rail}
            onClick={toggleRail}
            className="hidden size-8 flex-none cursor-pointer items-center justify-center rounded-control text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 md:flex"
          >
            <PanelLeft size={18} />
          </button>
          {crumb && (
            <nav aria-label="Vị trí hiện tại" className="flex min-w-0 items-center gap-2 font-body text-sm">
              {crumb.group && (
                <>
                  <span className="hidden truncate text-slate-500 sm:inline">{crumb.group}</span>
                  <ChevronRight size={14} className="hidden flex-none text-slate-400 sm:block" />
                </>
              )}
              <span className="truncate font-medium text-slate-900">{crumb.label}</span>
            </nav>
          )}
          {/* Tìm chức năng theo menu đã lọc quyền, Ctrl+K / ⌘K để focus (từ 768px) */}
          <div className="hidden min-w-0 flex-1 justify-center px-4 md:flex">
            <HeaderSearch sections={filteredSections} />
          </div>
          <div className="ml-auto flex flex-none items-center gap-0.5 md:ml-0 md:gap-2">
            <SupportButton />
            <AssistantLauncher navSlot={showBottomNav ? apexSlot : undefined} />
            {!showBottomNav && <ChatButton onOpenChat={openMiniChat} />}
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <div ref={contentRef} data-scroll-root className={`relative flex-1 overflow-y-auto font-body [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading [&_h4]:font-heading ${showBottomNav ? 'pb-24' : ''}`}>
          {/* Lớp bọc `contents` không đổi bố cục; chỉ khi đang che mới thành khối ẩn (giữ nguyên trang con, không mount lại) */}
          <div ref={pageRef} className={coverPath ? 'invisible h-full' : 'contents'}>
            {isPending ? <PageSkeleton path={path} /> : coverPath && !arrived ? null : denied ? <AccessDenied /> : children}
          </div>
          {coverPath && (
            <div className="absolute inset-0 z-20 overflow-hidden bg-white">
              <PageSkeleton path={coverPath} />
            </div>
          )}
        </div>
        {showBottomNav && <MobileBottomNav apexSlotRef={setApexSlot} />}
      </div>
      <MiniChatDock />
      <TrialWelcomeOverlay />
      <ModuleTour sections={filteredSections} />
      {/* useSearchParams cần Suspense */}
      <React.Suspense fallback={null}>
        <RowHighlighter />
        <AttendanceGate />
      </React.Suspense>
      {DevPermissionPanel && <DevPermissionPanel />}
    </div>
  );
}
