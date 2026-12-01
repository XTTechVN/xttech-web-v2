'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

export interface SectionDotItem {
  id: string;
  label: string;
}

const SECTION_DOTS: SectionDotItem[] = [
  { id: 'about', label: 'Tổng quan XT Tech' },
  { id: 'advise-cad', label: 'Bản vẽ 2D & 3D' },
  { id: 'brands', label: 'Hãng nhôm & Phụ kiện' },
  { id: 'pain-points', label: 'Vấn đề gặp phải' },
  { id: 'benefits', label: 'Cải tiến quản lý' },
  { id: 'ai-technology', label: 'Công nghệ AI' },
  { id: 'core-pillars', label: 'Giải pháp cốt lõi' },
  { id: 'featured-articles', label: 'Bài viết tiêu biểu' },
  { id: 'consultation', label: 'Đăng ký tư vấn' },
];

export const HeroSectionDots = () => {
  const [activeId, setActiveId] = useState<string>('about');
  const [isOnDarkSurface, setIsOnDarkSurface] = useState<boolean>(true);
  const [indicator, setIndicator] = useState<{ top: number; height: number }>({ top: 0, height: 20 });
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  // Khoá cập nhật activeId trong 700ms sau khi click điều hướng (null = không khoá)
  const scrollLockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const elements = SECTION_DOTS.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const handleScroll = () => {
      const viewportCenter = window.scrollY + window.innerHeight * 0.42;
      const navCenterY = window.scrollY + window.innerHeight * 0.5;

      const aboutEl = document.getElementById('about');
      const contactEl = document.getElementById('contact');
      const overAbout = aboutEl ? navCenterY >= aboutEl.offsetTop && navCenterY <= aboutEl.offsetTop + aboutEl.offsetHeight : false;
      const overContact = contactEl ? navCenterY >= contactEl.offsetTop : false;
      setIsOnDarkSurface(overAbout || overContact);

      // Khi vừa click điều hướng, giữ activeId ở mục đích để thanh trượt lướt thẳng mượt mà
      if (scrollLockTimerRef.current !== null) {
        return;
      }

      if (window.scrollY < 120) {
        setActiveId('about');
        return;
      }

      let currentId = elements[0].id;
      for (const el of elements) {
        const elTop = el.getBoundingClientRect().top + window.scrollY;
        if (elTop <= viewportCenter) {
          currentId = el.id;
        }
      }
      setActiveId(currentId);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollLockTimerRef.current !== null) window.clearTimeout(scrollLockTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    const activeBtn = buttonRefs.current[activeId];
    if (!activeBtn) return;
    setIndicator({
      top: activeBtn.offsetTop,
      height: activeBtn.offsetHeight,
    });
  }, [activeId]);

  const handleScrollTo = (id: string) => {
    setActiveId(id);
    if (scrollLockTimerRef.current !== null) window.clearTimeout(scrollLockTimerRef.current);
    scrollLockTimerRef.current = window.setTimeout(() => {
      scrollLockTimerRef.current = null;
    }, 700);

    if (id === 'about') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };


  return (
    <nav
      aria-label="Điều hướng các khối nội dung"
      className={cn(
        'group/nav fixed top-1/2 left-3 z-30 hidden -translate-y-1/2 rounded-2xl transition-all duration-300 lg:flex xl:left-4 2xl:left-6',
        isOnDarkSurface
          ? '2xl:hover:bg-slate-950/80 2xl:hover:px-3.5 2xl:hover:py-3 2xl:hover:shadow-xl 2xl:hover:ring-1 2xl:hover:ring-white/15 2xl:hover:backdrop-blur-md'
          : '2xl:hover:bg-white/92 2xl:hover:px-3.5 2xl:hover:py-3 2xl:hover:shadow-lg 2xl:hover:ring-1 2xl:hover:ring-slate-200/80 2xl:hover:backdrop-blur-md',
      )}
    >
      <div className="relative flex flex-col items-start gap-3 pl-2.5">
        {/* Thanh trượt dọc chạy mượt theo mục đang chọn */}
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(0, ${indicator.top}px, 0)`,
            height: `${indicator.height}px`,
          }}
          className={cn(
            'pointer-events-none absolute top-0 left-0 w-[3px] rounded-full transition-[transform,height,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isOnDarkSurface ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]' : 'bg-primary shadow-[0_0_8px_rgba(4,88,99,0.35)]',
          )}
        />

        {SECTION_DOTS.map((item, idx) => {
          const isActive = activeId === item.id;
          const num = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={item.id}
              ref={(el) => {
                buttonRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => handleScrollTo(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'true' : undefined}
              className="group flex cursor-pointer items-center gap-2.5 py-0.5 focus:outline-none"
            >
              {/* Số thứ tự 01..09 */}
              <span
                className={cn(
                  'w-5 text-left font-mono text-[11px] font-bold tracking-tight transition-colors duration-300',
                  isActive
                    ? isOnDarkSurface
                      ? 'text-white'
                      : 'text-primary'
                    : isOnDarkSurface
                      ? 'text-white/55 group-hover:text-white'
                      : 'text-slate-400 group-hover:text-primary',
                )}
              >
                {num}
              </span>

              {/* Đường gạch ngang */}
              <span
                className={cn(
                  'block rounded-full transition-all duration-300',
                  isActive
                    ? isOnDarkSurface
                      ? 'h-[2px] w-7 bg-white'
                      : 'h-[2px] w-7 bg-primary'
                    : isOnDarkSurface
                      ? 'h-[1.5px] w-4 bg-white/40 group-hover:w-6 group-hover:bg-white/80'
                      : 'h-[1.5px] w-4 bg-slate-300 group-hover:w-6 group-hover:bg-primary/70',
                )}
              />

              {/* Tên khối chỉ hiện trên màn hình PC rộng (2xl+), laptop chỉ hiện số + gạch */}
              <span
                className={cn(
                  'hidden text-xs font-semibold whitespace-nowrap transition-all duration-300 2xl:inline',
                  isActive
                    ? isOnDarkSurface
                      ? 'translate-x-0 text-white opacity-100'
                      : 'translate-x-0 text-slate-900 opacity-100'
                    : isOnDarkSurface
                      ? '-translate-x-1 text-white/80 opacity-0 group-hover/nav:translate-x-0 group-hover/nav:opacity-100 group-hover:text-white'
                      : '-translate-x-1 text-slate-600 opacity-0 group-hover/nav:translate-x-0 group-hover/nav:opacity-100 group-hover:text-slate-900',
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
