'use client';

import { memo, useCallback } from 'react';
import { Page } from 'react-pdf';

interface PdfPageSlotProps {
  pageNumber: number;
  /** Kích thước khung (px, đã nhân tỉ lệ và xoay) */
  width: number;
  height: number;
  scale: number;
  /** Hướng quay nội tại của trang (/Rotate) */
  pageRotate: number;
  /** Góc xoay thêm do người dùng */
  rotation: number;
  /** Chỉ vẽ canvas khi trang gần vùng nhìn */
  isNear: boolean;
  register: (pageNumber: number, el: Element | null) => void;
}

// Giới hạn độ phân giải canvas để máy yếu (iOS giới hạn khoảng 16 triệu điểm ảnh/canvas) không hết bộ nhớ khi phóng to
const MAX_DPR = 2;
const MAX_CANVAS_PIXELS = 12_000_000;

/** Một trang PDF: khung giữ chỗ đúng tỉ lệ, canvas chỉ tồn tại khi trang gần vùng nhìn. */
export const PdfPageSlot = memo(function PdfPageSlot({
  pageNumber,
  width,
  height,
  scale,
  pageRotate,
  rotation,
  isNear,
  register,
}: PdfPageSlotProps) {
  const setRef = useCallback((el: HTMLDivElement | null) => register(pageNumber, el), [register, pageNumber]);
  const deviceDpr = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, MAX_DPR);
  // Hạ DPR khi tổng điểm ảnh của canvas (rộng × cao × dpr²) vượt trần
  const dpr = Math.max(0.5, Math.min(deviceDpr, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(width * height, 1))));

  return (
    <div
      ref={setRef}
      data-page={pageNumber}
      className="relative shrink-0 overflow-hidden bg-white shadow-lg"
      style={{ width, height }}
    >
      {isNear ? (
        <Page
          pageNumber={pageNumber}
          scale={scale}
          rotate={(pageRotate + rotation) % 360}
          devicePixelRatio={dpr}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          loading={null}
          error={null}
          suspense={false}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-xs tabular-nums text-slate-300">
          {pageNumber}
        </span>
      )}
    </div>
  );
});
