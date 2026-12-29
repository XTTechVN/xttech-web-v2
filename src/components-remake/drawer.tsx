'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { isTopLayer, lockScroll, popLayer, pushLayer, unlockScroll } from './layers';
import { usePresence } from './use-presence';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Tên của hộp thoại cho trình đọc màn hình */
  label: string;
  /** Điện thoại: mặc định toàn màn hình; sheet = ngăn kéo từ đáy cao vừa nội dung (cho ô chọn, bộ lọc) */
  sheet?: boolean;
  /** Từ 768px: chiều rộng px (mặc định 440) hoặc 'content' = theo nội dung (320–640px) */
  width?: number | 'content';
  /** Drawer mở/đóng theo một bước lịch sử riêng (vd `?info=1` qua `utils/history-layer`): không thêm bước lịch sử thứ hai, nếu không Back phải bấm hai lần và lệch bước */
  historyManaged?: boolean;
  /** Lớp thêm cho vùng phủ, ví dụ nâng z-index */
  containerClassName?: string;
  /** Giữ bàn phím trong hộp thoại, kể cả khi có lớp khác mở sau (nằm khuất phía dưới): chặn Ctrl/⌘+K, vòng Tab trong panel, Esc chỉ gọi `onClose`; phím khác đi bình thường. Chỉ dùng cho hộp thoại phủ trên cùng và không có lớp con */
  trapKeys?: boolean;
  children: React.ReactNode;
}

const DEFAULT_WIDTH = 440;
export const EXIT_MS = 300;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

function keepFocusInside(e: KeyboardEvent, panel: HTMLElement | null) {
  const items = panel?.querySelectorAll<HTMLElement>(FOCUSABLE);
  if (!panel || !items?.length) return e.preventDefault();
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const outside = !panel.contains(active) || active === panel;
  if (e.shiftKey && (outside || active === first)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (outside || active === last)) {
    e.preventDefault();
    first.focus();
  }
}

// Drawer trống: chỉ có nền trắng, bo góc, hiệu ứng, scrim, Esc, khóa cuộn. Bên trong là children tùy ý
// (có thể ghép DrawerHeader / DrawerBody / DrawerFooter). Điện thoại: toàn màn hình nổi từ đáy lên.
// Từ 768px: panel bên phải, cao hết màn hình.
export function Drawer({ isOpen, onClose, label, sheet, width = DEFAULT_WIDTH, historyManaged, containerClassName, trapKeys, children }: DrawerProps) {
  const { mounted, closing, view } = usePresence(isOpen, children, EXIT_MS);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    lockScroll();
    panelRef.current?.focus();
    const layer = pushLayer(historyManaged ? undefined : () => onCloseRef.current());
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && isTopLayer(layer) && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    // Bắt ở pha capture để phím tắt toàn cục không lọt ra phía sau
    const onTrap = (e: KeyboardEvent) => {
      const search = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      if (!search && e.key !== 'Escape' && e.key !== 'Tab') return;
      e.stopImmediatePropagation();
      if (e.key === 'Tab') return keepFocusInside(e, panelRef.current);
      e.preventDefault();
      if (e.key === 'Escape') onCloseRef.current();
    };
    if (trapKeys) window.addEventListener('keydown', onTrap, true);
    return () => {
      window.removeEventListener('keydown', onTrap, true);
      document.removeEventListener('keydown', onKey);
      popLayer(layer);
      unlockScroll();
      previous?.focus();
    };
  }, [isOpen, historyManaged, trapKeys]);

  // Cho drawer con biết bề rộng panel để nằm sát bên trái
  useEffect(() => {
    const panel = panelRef.current;
    if (!mounted || !panel) return;
    const root = document.documentElement.style;
    const previous = root.getPropertyValue('--rm-drawer-w');
    const sync = () => root.setProperty('--rm-drawer-w', `${panel.offsetWidth}px`);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(panel);
    return () => {
      ro.disconnect();
      if (previous) root.setProperty('--rm-drawer-w', previous);
      else root.removeProperty('--rm-drawer-w');
    };
  }, [mounted]);

  if (!mounted) return null;

  const state = closing ? '' : undefined;

  return createPortal(
    <div className={cn('fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end md:p-2', containerClassName)}>
      <div className="rm-drawer-scrim absolute inset-0 bg-slate-900/40" data-closing={state} onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-closing={state}
        style={typeof width === 'number' ? ({ '--rm-w': `${width}px` } as React.CSSProperties) : undefined}
        className={cn(
          'rm-drawer-panel relative flex w-full flex-col overflow-y-auto bg-white outline-none md:h-auto md:max-h-none md:rounded-block md:border md:border-slate-200 md:shadow-2xl',
          width === 'content' ? 'md:w-auto md:min-w-80 md:max-w-xl' : 'md:w-(--rm-w)',
          sheet ? 'max-h-[90dvh] rounded-t-block' : 'h-dvh rounded-none',
        )}
      >
        {view}
      </div>
    </div>,
    document.body,
  );
}
