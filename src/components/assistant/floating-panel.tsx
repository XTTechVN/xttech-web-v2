'use client';

import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';

interface Props {
  label: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Khung nổi của APEX: không lớp phủ, không vào ngăn xếp `layers.ts`, nằm trên `Modal` và hộp con (z-50) */
export function FloatingPanel({ label, className, style, children }: Props) {
  return createPortal(
    <div
      data-scroll-isolated
      role="complementary"
      aria-label={label}
      onKeyDown={(e) => {
        // Esc trong khung không đóng lớp bên dưới; đang mở menu chọn thì để menu nhận và tự đóng
        if (e.key === 'Escape' && !e.currentTarget.querySelector('[aria-haspopup="listbox"][aria-expanded="true"]')) e.stopPropagation();
      }}
      style={style}
      className={cn('fixed z-[55] flex-col overflow-hidden rounded-block border border-slate-200 bg-white font-body shadow-2xl print:hidden', className)}
    >
      {children}
    </div>,
    document.body,
  );
}
