'use client';

import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { SidebarSectionProps } from '@/components/sidebar/sidebar';
import { markTrialWelcomeSeen } from '@/actions/me';
import { MODULE_TOUR_TEXT as TEXT } from '@/config/module-tour';
import { useMeStore } from '@/stores/useMeStore';
import { useModuleTourStore } from '@/stores/useModuleTourStore';
import { cn } from '@/utils';
import { TourPanel } from './tour-panel';
import { TourSpotlight } from './tour-spotlight';
import { TourToolbar } from './tour-toolbar';
import { useSpotlight } from './use-spotlight';
import { useTourLayer } from './use-tour-layer';
import { useTourSteps } from './use-tour-steps';

const PANEL_TOP = 56;

// Tour giới thiệu từng phân hệ: nhóm menu sáng lên bên trái, mô tả chi tiết ở vùng nội dung
export function ModuleTour({ sections }: { sections: SidebarSectionProps[] }) {
  const { steps, index, isOpen, current } = useTourSteps(sections);
  const goTo = useModuleTourStore((s) => s.goTo);
  const close = useModuleTourStore((s) => s.close);
  const reduced = !!useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const spotlight = useSpotlight(current?.groupKey);

  const prev = () => goTo(Math.max(index - 1, 0));
  // đi hết tour mới tính là đã xem; bỏ qua giữa chừng thì lần tải trang sau lớp chào mừng hiện lại
  const skip = () => {
    const userId = useModuleTourStore.getState().userId;
    // không cho lớp chào mừng bật lại ngay trong phiên này
    if (userId) useMeStore.getState().dismissTrialWelcome(userId);
    close();
  };
  const finish = () => {
    markTrialWelcomeSeen().catch(() => {});
    skip();
  };
  const next = () => (index >= steps.length - 1 ? finish() : goTo(index + 1));
  useTourLayer(isOpen, panelRef, { onClose: skip, onPrev: prev, onNext: next });

  // chỉ mở sau thao tác bấm nên lúc render trên server luôn đóng
  if (typeof document === 'undefined') return null;

  const { group, isHeader } = spotlight;
  // menu bên trái: bảng nằm sát phải menu; nút trên thanh đầu: bảng nằm ngay dưới nút; màn hẹp không có menu: toàn màn hình
  const side = !group ? 'none' : isHeader ? 'top' : 'left';
  const box = {
    none: { left: 8, top: 'max(0.5rem, env(safe-area-inset-top))' },
    left: { left: (group?.left ?? 0) + (group?.width ?? 0) + 22, top: PANEL_TOP },
    top: { left: 'max(0.5rem, calc(100% - 656px))', top: (group?.top ?? 0) + (group?.height ?? 0) + 16 },
  }[side];
  const clamp = (v: number, max: number) => Math.min(Math.max(v, 24), max);
  // mũi tên trỏ vào giữa mục tiêu
  let arrow: { top?: number; left?: number } = {};
  if (group && side === 'left') arrow = { top: clamp(group.top + group.height / 2 - PANEL_TOP, window.innerHeight - PANEL_TOP - 40) };
  if (group && side === 'top') {
    const panelLeft = Math.max(8, window.innerWidth - 656);
    arrow = { left: clamp(group.left + group.width / 2 - panelLeft, window.innerWidth - panelLeft - 40) };
  }

  return createPortal(
    <AnimatePresence>
      {current && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={TEXT.ariaLabel}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[90] h-dvh overflow-hidden font-body outline-none"
        >
          <TourSpotlight spotlight={spotlight} label={TEXT.badge(index + 1, current.title)} />
          <div
            className="absolute right-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] w-auto max-w-[640px] transition-[left] duration-300 md:right-4 md:bottom-3"
            style={box}
          >
            {side !== 'none' && (
              <span
                aria-hidden
                className={cn(
                  'absolute size-4 rotate-45 border-white/25 bg-[#2f4d53]/90 transition-[top,left] duration-300',
                  side === 'left' ? '-left-2 -translate-y-1/2 border-b border-l' : '-top-2 -translate-x-1/2 border-t border-l',
                )}
                style={arrow}
              />
            )}
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/25 bg-[#2f4d53]/90 text-white shadow-2xl backdrop-blur-xl">
              <TourToolbar index={index} total={steps.length} onPrev={prev} onNext={next} onClose={skip} />
              <TourPanel key={current.groupKey} step={current} reduced={reduced} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
