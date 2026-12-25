'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { XTLogo } from '@/components';
import { PLATFORM_NAV } from '../../_constants/platform.constants';

export interface SidebarProps {
  active?: string;
  collapsed: boolean;
  drawer?: boolean; // menu trượt ở điện thoại: mục đang chọn chỉ bo tròn, không khoét góc
  trialEnding: number;
  paid?: { count: number; total: number; percent: number };
  onNavigate: () => void;
  onToggle: () => void;
}

// Mọi khối 36px và icon menu chung một trục dọc (x = 32px), ở cả hai trạng thái
export function PlatformSidebar({ active, collapsed, drawer, trialEnding, paid, onNavigate, onToggle }: SidebarProps) {
  const label = drawer ? '' : 'pf-label';
  return (
    <nav
      aria-label="Menu quản trị nền tảng"
      className={`flex h-full flex-col gap-1 overflow-x-hidden overflow-y-auto py-3 pl-2 text-white/70 transition-[width] duration-500 ease-out ${collapsed ? 'w-16' : 'w-56'}`}
    >
      <div className="mb-3 flex items-center gap-2 pl-1.5 pr-2">
        {!collapsed && (
          <>
            <span className="grid size-9 flex-none place-items-center rounded-full bg-white">
              <XTLogo className="size-6" aria-hidden="true" />
            </span>
            <span className={`${label} min-w-0 flex-1 whitespace-nowrap leading-tight`}>
              <span className="block font-heading text-sm font-semibold text-white">XTTECH</span>
              <span className="block truncate text-xs">Quản trị nền tảng</span>
            </span>
          </>
        )}
        <button type="button" onClick={onToggle} aria-label={collapsed ? 'Mở rộng menu' : drawer ? 'Đóng menu' : 'Thu gọn menu'} className="grid size-9 flex-none place-items-center rounded-full bg-white/10 hover:bg-white/20">
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      {PLATFORM_NAV.map((item) => {
        const on = item.href === active;
        const Icon = item.icon;
        const badge = item.href === '/platform/organizations' && trialEnding > 0 ? trialEnding : null;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={on ? 'page' : undefined}
            aria-label={item.label}
            title={item.label}
            className={`relative flex min-h-11 flex-none items-center gap-2 pl-[15px] pr-3 text-sm transition-colors duration-300 ${on ? `font-medium text-primary ${drawer ? 'mr-2' : ''}` : 'mr-2 rounded-full hover:bg-white/10 hover:text-white'}`}
          >
            {on && (
              <motion.span layoutId="platform-pill" className={`absolute inset-0 bg-white ${drawer ? 'rounded-full' : 'pf-notch rounded-l-full'}`} transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
            )}
            <Icon size={18} className="relative flex-none" aria-hidden="true" />
            {!collapsed && <span className={`${label} relative min-w-0 flex-1 truncate`}>{item.label}</span>}
            {!collapsed && badge && (
              <span className="relative rounded-full bg-warning px-1.5 text-xs text-white" title={`${badge} doanh nghiệp sắp hết hạn dùng thử`}>
                {badge}
              </span>
            )}
          </Link>
        );
      })}
      <div className="mt-auto flex flex-col gap-2 pr-2 pt-3">
        {paid && (
          <div className="flex items-center gap-2 rounded-block bg-white/10 px-1.5 py-2">
            <span
              className="grid size-9 flex-none place-items-center rounded-full text-[10px] text-white"
              style={{ background: `conic-gradient(var(--color-hero-accent) ${paid.percent}%, rgb(255 255 255 / 0.2) 0)` }}
            >
              <span className="grid size-7 place-items-center rounded-full bg-hero-bg-to">{paid.percent}%</span>
            </span>
            {!collapsed && (
              <span className={`${label} min-w-0 whitespace-nowrap text-xs leading-tight`}>
                <span className="block text-white">Đang trả phí</span>
                <span className="block truncate">
                  {paid.count}/{paid.total} doanh nghiệp
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
