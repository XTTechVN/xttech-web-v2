'use client';

import React from 'react';
import { cn } from '@/utils';
import { ChevronDown, Plus } from 'lucide-react';
import { Avatar } from '@/components';

export interface SidebarSubItem {
  id: string;
  label: string;
  href?: string;
}

export interface SidebarItemProps {
  id: string;
  label: string;
  icon?: React.ReactNode;
  href?: string;
  disabled?: boolean;
  subItems?: SidebarSubItem[];
  customRender?: (isCollapsed: boolean, activeId?: string) => React.ReactNode;
}

export interface SidebarSectionProps {
  title?: string;
  items: SidebarItemProps[];
  showAddButton?: boolean;
  onAddClick?: () => void;
}

export interface SidebarBrandProps {
  name?: string;
  subtitle?: string;
  logo?: string | React.ReactNode;
  onClick?: () => void;
}

export interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  sections: SidebarSectionProps[];
  activeId?: string;
  onItemSelect?: (item: SidebarItemProps) => void;
  brand?: SidebarBrandProps;
  user?: {
    name: string;
    role: string;
    avatar: string;
  };
  /** Khối cố định ở đáy sidebar (ví dụ menu người dùng) */
  footer?: React.ReactNode;
  variant?: 'light' | 'dark' | 'brand';
  /** Thu gọn thành thanh icon (chỉ logo và biểu tượng mục) */
  rail?: boolean;
  /** Mở tạm một nhóm đang gập (tour giới thiệu), không ghi vào lựa chọn đã nhớ */
  forceOpenGroup?: string;
  onUserClick?: () => void;
  /** Chỉ với variant 'brand': mục đang mở khoét góc nối liền vào khung trắng bên phải (menu cố định ở desktop) */
  notch?: boolean;
}

const ROW =
  'flex min-h-10 w-full cursor-pointer items-center gap-3 px-3 text-left text-[13px] transition-colors duration-(--rm-dur-fast) disabled:cursor-not-allowed disabled:opacity-40 active:bg-rm-primary-soft';

const COLLAPSED_KEY = 'xt-sidebar-collapsed';

// Nhóm đã gập nhớ theo trình duyệt (chỉ là tiện ích, không bắt buộc)
function readCollapsed(): string[] {
  try {
    const raw = localStorage.getItem(COLLAPSED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// Giao diện sidebar theo /remake: nền trắng, viền mảnh, mục đang chọn nền primary-soft. Menu phẳng, không lồng nhau.
// variant 'brand': nền trong suốt đặt trên .pf-frame, chữ trắng, mục đang chọn nền trắng (giống khu quản trị nền tảng)
const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  ({ sections = [], activeId, onItemSelect, brand, user, footer, className, onUserClick, rail = false, forceOpenGroup, variant = 'light', notch = false, ...props }, ref) => {
    const brandTone = variant === 'brand';
    const baseId = React.useId();
    const [collapsed, setCollapsed] = React.useState<string[]>([]);
    const [loaded, setLoaded] = React.useState(false);

    React.useEffect(() => {
      setCollapsed(readCollapsed());
      setLoaded(true);
    }, []);

    // Nhóm chứa trang đang mở luôn được mở
    React.useEffect(() => {
      if (!loaded) return;
      const group = sections.find((sec) => sec.title && sec.items.some((i) => i.id === activeId));
      if (group?.title) setCollapsed((prev) => (prev.includes(group.title!) ? prev.filter((t) => t !== group.title) : prev));
    }, [loaded, activeId, sections]);

    // variant 'brand': đổi mục đang chọn ngay lúc bấm, không chờ trang mới dựng xong
    const [picked, setPicked] = React.useState<{ id: string; from?: string } | null>(null);
    if (picked && picked.from !== activeId) setPicked(null);
    const shownId = picked && picked.from === activeId ? picked.id : activeId;

    // variant 'brand': một nền trắng dùng chung, trượt tới mục đang mở (đo theo vị trí thật của nút)
    const navRef = React.useRef<HTMLElement>(null);
    const [pill, setPill] = React.useState<{ top: number; left: number; width: number; height: number } | null>(null);
    React.useLayoutEffect(() => {
      const nav = navRef.current;
      if (!brandTone || !nav) return;
      const measure = () => {
        const el = nav.querySelector<HTMLElement>('[aria-current="page"]');
        if (!el || el.closest('[inert]')) return setPill(null);
        const a = el.getBoundingClientRect();
        const b = nav.getBoundingClientRect();
        setPill({ top: a.top - b.top + nav.scrollTop, left: a.left - b.left, width: a.width, height: a.height });
      };
      measure();
      // Gập/mở nhóm, thu gọn thanh bên đều đổi vị trí mục đang mở
      const observer = new ResizeObserver(measure);
      observer.observe(nav);
      Array.from(nav.children).forEach((child) => observer.observe(child));
      return () => observer.disconnect();
    }, [brandTone, shownId, sections, collapsed, rail]);

    // variant 'brand': ô mờ chạy theo chuột giữa các mục. `slide` = false ở lần hiện đầu để không bay từ chỗ cũ tới
    const [hover, setHover] = React.useState<{ style: { top: number; left: number; width: number; height: number }; visible: boolean; slide: boolean } | null>(null);
    const trackHover = (e: React.PointerEvent<HTMLElement>) => {
      const nav = navRef.current;
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-row]:not(:disabled)');
      if (!brandTone || e.pointerType === 'touch' || !nav || !el) return;
      const a = el.getBoundingClientRect();
      const b = nav.getBoundingClientRect();
      const style = { top: a.top - b.top + nav.scrollTop, left: a.left - b.left, width: a.width, height: a.height };
      setHover((prev) => ({ style, visible: true, slide: Boolean(prev?.visible) }));
    };
    const hideHover = () => setHover((prev) => prev && { ...prev, visible: false });

    // Ô trắng co giãn kiểu slime mỗi khi đổi chỗ: kéo dài lúc phóng đi, dẹt lúc chạm đích, rung giảm dần
    const pillRef = React.useRef<HTMLSpanElement>(null);
    const lastTop = React.useRef<number | null>(null);
    const pillTop = pill?.top;
    React.useLayoutEffect(() => {
      const from = lastTop.current;
      lastTop.current = pillTop ?? null;
      // Lệch ít hơn một mục là đang bám theo lúc gập/mở nhóm, không phải đổi mục
      if (from === null || pillTop === undefined || Math.abs(pillTop - from) < 30) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      pillRef.current?.animate({ scale: ['1 1', '1 1.07', '1 0.96', '1 1.022', '1 0.99', '1 1'], offset: [0, 0.25, 0.45, 0.62, 0.8, 1] }, { duration: 650, easing: 'ease-in-out' });
    }, [pillTop]);

    const toggle = (title: string) => {
      hideHover(); // gập/mở nhóm làm các mục đổi chỗ
      setCollapsed((prev) => {
        const next = prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title];
        try {
          localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
        } catch {
          /* không lưu được thì bỏ qua */
        }
        return next;
      });
    };

    return (
      <div
        ref={ref}
        className={cn('flex select-none flex-col overflow-hidden font-body transition-[width] duration-(--rm-dur) ease-rm', brandTone ? 'text-white/90' : 'border-r border-rm-line bg-rm-surface text-rm-text', rail ? 'w-14' : 'w-rm-sidebar', className)}
        {...props}
      >
        {(brand || user) && (
          <button
            type="button"
            onClick={() => (brand?.onClick ? brand.onClick() : onUserClick?.())}
            className={cn('flex h-12 flex-none cursor-pointer items-center gap-3 text-left transition-[padding] duration-(--rm-dur) ease-rm', rail ? 'px-3' : 'px-4', brandTone && 'h-[72px]', brandTone && rail && 'px-2.5')}
          >
            {brand ? (
              <>
                {typeof brand.logo === 'string' ? (
                  <img src={brand.logo} alt={brand.name || 'Brand'} className="size-8 flex-none object-contain" />
                ) : (
                  <span className={cn('flex size-8 flex-none items-center justify-center', brandTone && 'size-9')}>{brand.logo}</span>
                )}
                <span className={cn('min-w-0 transition-opacity duration-(--rm-dur) ease-rm', rail && 'opacity-0')}>
                  <span className={cn('block truncate font-heading text-base font-semibold leading-5', brandTone ? 'text-white' : 'text-rm-primary')}>{brand.name || 'XTTECH'}</span>
                  {brand.subtitle && <span className={cn('block truncate text-xs leading-4', brandTone ? 'text-white/70' : 'text-rm-muted')}>{brand.subtitle}</span>}
                </span>
              </>
            ) : (
              user && (
                <>
                  <Avatar src={user.avatar} name={user.name} size="md" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-rm-text">{user.name}</span>
                    <span className="block truncate text-xs text-rm-muted">{user.role}</span>
                  </span>
                </>
              )
            )}
          </button>
        )}

        <nav ref={navRef} onPointerOver={trackHover} onPointerLeave={hideHover} aria-label="Điều hướng chính" className={cn('no-scrollbar relative min-h-0 flex-1 overflow-y-auto pb-4 transition-[padding] duration-(--rm-dur) ease-rm', brandTone ? 'pl-2 pt-[18px]' : rail ? 'px-2' : 'px-3')}>
          {hover && (
            <span
              aria-hidden="true"
              data-hover-pill=""
              style={{ ...hover.style, top: 0, transform: `translateY(${hover.style.top}px)` }}
              className={cn(
                'pointer-events-none absolute rounded-full bg-white/15 ease-[cubic-bezier(0.3,0,0.2,1.2)] motion-reduce:transition-none',
                hover.slide ? 'transition-[transform,opacity] duration-[250ms]' : 'transition-opacity duration-150',
                !hover.visible && 'opacity-0',
              )}
            />
          )}
          {pill && (
            // Lớp ngoài lo di chuyển, lớp trong lo co giãn: để chung một phần tử thì `scale` nhân luôn cả quãng đường
            <span
              aria-hidden="true"
              style={{ top: 0, left: pill.left, width: pill.width, height: pill.height, transform: `translateY(${pill.top}px)` }}
              className="absolute will-change-transform transition-[transform] duration-[650ms] ease-[linear(0,0.03_6%,0.2_14%,0.6_23%,0.93_31%,1.028_40%,1.019_47%,0.989_57%,0.993_63%,1.004_72%,1.002_79%,0.999_86%,1)] motion-reduce:transition-none"
            >
              <span ref={pillRef} className={cn('absolute inset-0 bg-white', notch ? 'pf-notch rounded-l-full' : 'rounded-full')} />
            </span>
          )}
          {sections.map((section, sIdx) => {
            const title = section.title;
            const isOpen = rail || !title || title === forceOpenGroup || !collapsed.includes(title);
            const listId = `${baseId}-${sIdx}`;
            return (
              <div key={title ?? sIdx} data-tour-group={title ?? 'main'} className={cn(sIdx > 0 && 'mt-3')}>
                {title && rail && sIdx > 0 && <div className={cn('mx-2 mb-2 border-t', brandTone ? 'mr-4 border-white/15' : 'border-rm-line')} />}
                {title && !rail && (
                  <div className={cn('mb-1 flex items-center justify-between', brandTone && 'mr-2')}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={listId}
                      onClick={() => toggle(title)}
                      className={cn(
                        'flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-3 text-left text-[13px] font-semibold',
                        brandTone ? 'rounded-full text-white hover:bg-white/10' : 'rounded-rm text-rm-text hover:bg-rm-bg',
                      )}
                    >
                      <span className="truncate">{title}</span>
                      <ChevronDown
                        size={14}
                        className={cn('flex-none transition-transform duration-(--rm-dur-fast)', brandTone ? 'text-white/50' : 'text-rm-muted', !isOpen && '-rotate-90')}
                      />
                    </button>
                    {section.showAddButton && (
                      <button
                        type="button"
                        aria-label={`Thêm vào ${title}`}
                        onClick={section.onAddClick}
                        className="ml-1 flex-none cursor-pointer rounded-rm p-0.5 text-rm-muted hover:bg-rm-bg"
                      >
                        <Plus size={12} />
                      </button>
                    )}
                  </div>
                )}
                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-(--rm-dur) ease-rm',
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <ul id={listId} inert={!isOpen} className={cn('flex min-h-0 flex-col', 'overflow-hidden')}>
                    {section.items.map((item) => {
                      if (item.customRender) return <li key={item.id}>{item.customRender(rail, activeId)}</li>;
                      const active = shownId === item.id;
                      return (
                        <li key={item.id} className={cn(brandTone && 'flex flex-col')}>
                          <button
                            type="button"
                            data-row=""
                            disabled={item.disabled}
                            title={item.label}
                            aria-current={active ? 'page' : undefined}
                            onClick={() => {
                              if (brandTone) setPicked({ id: item.id, from: activeId });
                              onItemSelect?.(item);
                            }}
                            aria-label={item.label}
                            className={cn(
                              ROW,
                              !brandTone && 'rounded-rm',
                              !brandTone && (active ? 'bg-rm-primary-soft font-medium text-rm-primary' : 'text-rm-text hover:bg-rm-bg'),
                              brandTone && 'relative mr-2 w-auto rounded-full duration-[650ms] ease-[cubic-bezier(0.75,0,0.2,1.5)] active:bg-white/15',
                              brandTone && !active && 'hover:text-white',
                              brandTone && active && 'font-medium text-primary active:bg-transparent',
                              brandTone && active && notch && 'mr-0 rounded-r-none',
                            )}
                          >
                            {item.icon && <span className="flex-none">{item.icon}</span>}
                            <span className={cn('min-w-0 flex-1 truncate transition-opacity duration-(--rm-dur) ease-rm', rail && 'opacity-0')}>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>

        {footer && <div className="flex-none border-t border-rm-line p-2">{footer}</div>}
      </div>
    );
  },
);

Sidebar.displayName = 'Sidebar';

export default Sidebar;
export { Sidebar };
