import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { DoorCadRenderer } from '../cad-engine/door-cad-renderer';
import { parseDoorSystemConfig, type ParsedDoorSystemConfig } from '../door-thumbnail';
import { dataUrlToPngBytes } from '@/utils/glass-excel/glass-pane-canvas';

export interface DoorCadPngOptions {
  hideDimensions?: boolean;
  /** Cạnh dài nhất của PNG (px); bỏ trống thì dùng scale */
  maxSidePx?: number;
  /** Hệ số nhân theo viewBox khi không đặt maxSidePx */
  scale?: number;
  /** Định danh duy nhất cho các id SVG (gradient, clipPath) */
  idKey?: string;
}

export interface DoorCadPngResult {
  bytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

function parseSvgViewBox(svgEl: SVGSVGElement): { vbW: number; vbH: number } {
  const parts = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return { vbW: parts[2], vbH: parts[3] };
  return { vbW: 540, vbH: 500 };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('SVG rasterize failed'));
    img.src = src;
  });
}

/**
 * Vẽ cửa CAD từ cấu hình đã parse ra PNG nền trắng.
 * NÉM LỖI khi không vẽ được (không rootCell, không có canvas/svg, rasterize hỏng); không trả ảnh giả.
 */
export async function renderParsedDoorCadPng(
  cfg: ParsedDoorSystemConfig,
  options: DoorCadPngOptions = {},
): Promise<DoorCadPngResult> {
  if (!cfg.rootCell) throw new Error('Cửa chưa có bản vẽ (rootCell)');
  if (typeof document === 'undefined') throw new Error('Không có môi trường trình duyệt');

  const { hideDimensions = false, maxSidePx, scale = 1.15, idKey = 'png' } = options;
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;
  let objectUrl: string | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    container = document.createElement('div');
    container.style.cssText =
      'position:fixed;left:-10000px;top:0;width:580px;height:580px;pointer-events:none;opacity:0;overflow:hidden;background:#ffffff;';
    document.body.appendChild(container);

    const rootCell = cfg.rootCell;
    root = createRoot(container);
    flushSync(() => {
      root?.render(
        React.createElement(DoorCadRenderer, {
          id: `door-png-${idKey}`,
          hideDimensions,
          w: cfg.w,
          h: cfg.h,
          aluminumColor: cfg.aluminumColor,
          hardwareColor: cfg.hardwareColor,
          frameShape: cfg.frameShape,
          rootCell,
          frameConfig: cfg.frameConfig,
          sashConfig: cfg.sashConfig,
          selectedCellId: null,
          onSelectCell: () => {},
        }),
      );
    });

    const svgEl = container.querySelector('svg');
    if (!svgEl) throw new Error('Không có SVG sau khi vẽ');

    const { vbW, vbH } = parseSvgViewBox(svgEl);
    const factor = maxSidePx ? maxSidePx / Math.max(vbW, vbH) : scale;
    const targetW = Math.max(1, Math.round(vbW * factor));
    const targetH = Math.max(1, Math.round(vbH * factor));
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svgEl.setAttribute('width', String(targetW));
    svgEl.setAttribute('height', String(targetH));

    const serialized = new XMLSerializer().serializeToString(svgEl);
    objectUrl = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }));
    const img = await loadImageElement(objectUrl);

    canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không tạo được canvas 2D');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return { bytes: dataUrlToPngBytes(canvas.toDataURL('image/png')), widthPx: targetW, heightPx: targetH };
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (root) root.unmount();
    if (container && container.parentNode) container.remove();
  }
}

/** Ảnh xem trước gửi BE: bỏ kích thước, tối đa 320 px. Ném lỗi nếu vẽ thất bại. */
export async function renderDoorCadPng(
  renderConfig: Record<string, unknown>,
  options: DoorCadPngOptions = { hideDimensions: true, maxSidePx: 320 },
): Promise<DoorCadPngResult> {
  return renderParsedDoorCadPng(parseDoorSystemConfig(renderConfig), options);
}
