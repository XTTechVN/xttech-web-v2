'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Maximize2, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';

interface PdfViewerToolbarProps {
  pageLabel: string;
  numPages: number | null;
  scale: number;
  canZoomOut: boolean;
  canZoomIn: boolean;
  onPageInputChange: (value: string) => void;
  onPageInputFocus: () => void;
  onPageCommit: () => void;
  onPrev: () => void;
  onNext: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFit: () => void;
  onRotate: () => void;
}

// Mục tiêu chạm 40px trên điện thoại, gọn lại 32px trên desktop
const BTN =
  'size-10 md:size-8 inline-flex items-center justify-center shrink-0 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:bg-slate-800 md:hover:text-white md:hover:bg-slate-800';

export const PdfViewerToolbar: React.FC<PdfViewerToolbarProps> = ({
  pageLabel,
  numPages,
  scale,
  canZoomOut,
  canZoomIn,
  onPageInputChange,
  onPageInputFocus,
  onPageCommit,
  onPrev,
  onNext,
  onZoomOut,
  onZoomIn,
  onFit,
  onRotate,
}) => (
  <div className="h-12 px-2 sm:px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-1 shrink-0 z-10 text-slate-300">
    <div className="flex items-center gap-0.5 sm:gap-1.5">
      <button type="button" onClick={onPrev} disabled={!numPages} className={BTN} title="Trang trước" aria-label="Trang trước">
        <ChevronLeft size={18} />
      </button>
      <div className="flex items-center gap-1 text-xs font-medium text-slate-300">
        <input
          type="text"
          inputMode="numeric"
          value={pageLabel}
          onChange={(e) => onPageInputChange(e.target.value)}
          onFocus={(e) => {
            onPageInputFocus();
            e.currentTarget.select();
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={onPageCommit}
          aria-label="Số trang"
          className="w-10 h-10 md:w-9 md:h-7 text-center rounded-md bg-slate-800 border border-slate-700 text-white font-mono text-base md:text-xs focus:outline-none focus:border-primary"
        />
        <span className="text-slate-400 tabular-nums">/ {numPages || '...'}</span>
      </div>
      <button type="button" onClick={onNext} disabled={!numPages} className={BTN} title="Trang tiếp theo" aria-label="Trang tiếp theo">
        <ChevronRight size={18} />
      </button>
    </div>

    <div className="flex items-center gap-0.5 sm:gap-1.5">
      <button type="button" onClick={onZoomOut} disabled={!canZoomOut} className={BTN} title="Thu nhỏ" aria-label="Thu nhỏ">
        <ZoomOut size={16} />
      </button>
      <span className="hidden sm:block text-[11px] font-mono tabular-nums px-0.5 text-slate-300 min-w-9 text-center select-none">
        {Math.round(scale * 100)}%
      </span>
      <button type="button" onClick={onZoomIn} disabled={!canZoomIn} className={BTN} title="Phóng to" aria-label="Phóng to">
        <ZoomIn size={16} />
      </button>
      <button
        type="button"
        onClick={onFit}
        className={`${BTN} gap-1 text-[11px] font-medium md:w-auto md:px-2`}
        title="Vừa màn hình"
        aria-label="Vừa màn hình"
      >
        <Maximize2 size={15} />
        <span className="hidden md:inline">Vừa màn hình</span>
      </button>
      <button
        type="button"
        onClick={onRotate}
        className={`${BTN} ml-0.5`}
        title="Xoay 90°"
        aria-label="Xoay 90 độ"
      >
        <RotateCw size={15} />
      </button>
    </div>
  </div>
);
