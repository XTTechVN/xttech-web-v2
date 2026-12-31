'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { isTopLayer, popLayer, pushLayer } from '@/components-remake/layers';
import { INFO_TITLE } from './info-type';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Hàng đứng yên ngay dưới tiêu đề (tab, bộ lọc) */
  toolbar?: ReactNode;
  children: ReactNode;
}

/** Màn con của cột thông tin (kiểu Zalo): trượt từ phải sang, phủ lên khối `data-info-host` gần nhất, có nút quay lại */
export function InfoSubPanel({ open, onClose, title, toolbar, children }: Props) {
  const [host, setHost] = useState<Element | null>(null);
  const still = useReducedMotion();
  const anchor = useCallback((el: HTMLSpanElement | null) => {
    if (el) setHost(el.closest('[data-info-host]'));
  }, []);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Một lớp nổi riêng: Esc và Back quay về cột thông tin, không đóng luôn ngăn kéo
  useEffect(() => {
    if (!open) return;
    const layer = pushLayer(() => onCloseRef.current());
    // Đang xem ảnh phóng to thì Esc chỉ đóng ảnh
    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && isTopLayer(layer) && !document.querySelector('.ant-image-preview') && onCloseRef.current();
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      popLayer(layer);
    };
  }, [open]);

  return (
    <>
      <span ref={anchor} hidden />
      {host &&
        createPortal(
          <AnimatePresence>
            {open && (
              // Chậm - nhanh - chậm
              <motion.div
                initial={{ x: still ? 0 : '100%' }}
                animate={{ x: 0 }}
                exit={{ x: still ? 0 : '100%' }}
                transition={{ duration: still ? 0 : 0.3, ease: 'easeInOut' }}
                className="absolute inset-0 z-30 flex flex-col bg-white text-left"
              >
                <header className="flex min-h-14 flex-none items-center gap-1 border-b border-slate-200 px-2">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Quay lại"
                    className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full text-slate-600 transition active:bg-slate-100 md:hover:bg-slate-100"
                  >
                    <ChevronLeft size={20} strokeWidth={1.5} aria-hidden />
                  </button>
                  <h2 className={`min-w-0 flex-1 truncate text-center text-slate-900 ${INFO_TITLE}`}>{title}</h2>
                  <span className="size-10 flex-none" aria-hidden />
                </header>
                {toolbar}
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">{children}</div>
              </motion.div>
            )}
          </AnimatePresence>,
          host,
        )}
    </>
  );
}
