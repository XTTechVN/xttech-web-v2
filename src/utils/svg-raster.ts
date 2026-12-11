import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

/**
 * Vẽ một phần tử React SVG ra ảnh bitmap ngay trên trình duyệt (createRoot + flushSync + XMLSerializer).
 * Module độc lập: không phụ thuộc Door Studio hay xuất Excel. Không dùng react-dom/server.
 */

export interface SvgRasterSize {
  widthPx: number;
  heightPx: number;
}

export interface PngRasterResult {
  bytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

export interface RasterizeReactSvgOptions {
  /** Kích thước ảnh đích (px) tính từ viewBox của thẻ `<svg>` đầu tiên. */
  resolveSize: (vbW: number, vbH: number) => SvgRasterSize;
  /** Thời gian tối đa chờ trình duyệt nạp ảnh SVG (ms). */
  timeoutMs?: number;
}

const DEFAULT_LOAD_TIMEOUT_MS = 15000;
const OFFSCREEN_CONTAINER_CSS =
  'position:fixed;left:-10000px;top:0;width:580px;height:580px;pointer-events:none;opacity:0;overflow:hidden;background:#ffffff;';

export function dataUrlToPngBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const binary = atob(commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function parseSvgViewBox(svgEl: SVGSVGElement): { vbW: number; vbH: number } {
  const parts = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return { vbW: parts[2], vbH: parts[3] };
  return { vbW: 540, vbH: 500 };
}

function loadImageElement(src: string, timeoutMs: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('SVG rasterize timeout'));
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('SVG rasterize failed'));
    };
    img.src = src;
  });
}

/**
 * Dựng `element` ngoài màn hình, tuần tự hóa thẻ `<svg>` đầu tiên thành ảnh rồi giao cho `consume`
 * (vẽ lên canvas của nơi gọi). Luôn dọn root React, container và Blob URL. NÉM LỖI khi không vẽ được.
 */
export async function withRenderedSvgImage<T>(
  element: ReactElement,
  options: RasterizeReactSvgOptions,
  consume: (img: HTMLImageElement, size: SvgRasterSize) => T,
): Promise<T> {
  if (typeof document === 'undefined') throw new Error('Không có môi trường trình duyệt');
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;
  let objectUrl: string | null = null;

  try {
    container = document.createElement('div');
    container.style.cssText = OFFSCREEN_CONTAINER_CSS;
    document.body.appendChild(container);

    const mountedRoot = createRoot(container);
    root = mountedRoot;
    flushSync(() => {
      mountedRoot.render(element);
    });

    const svgEl = container.querySelector('svg');
    if (!svgEl) throw new Error('Không có SVG sau khi vẽ');

    const { vbW, vbH } = parseSvgViewBox(svgEl);
    const size = options.resolveSize(vbW, vbH);
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svgEl.setAttribute('width', String(size.widthPx));
    svgEl.setAttribute('height', String(size.heightPx));

    const serialized = new XMLSerializer().serializeToString(svgEl);
    objectUrl = URL.createObjectURL(new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' }));
    const img = await loadImageElement(objectUrl, options.timeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS);
    return consume(img, size);
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (root) root.unmount();
    if (container && container.parentNode) container.remove();
  }
}

/** Vẽ phần tử React SVG ra PNG nền trắng đúng kích thước `resolveSize`. NÉM LỖI khi không vẽ được. */
export async function rasterizeReactSvg(
  element: ReactElement,
  options: RasterizeReactSvgOptions,
): Promise<PngRasterResult> {
  return withRenderedSvgImage(element, options, (img, { widthPx, heightPx }) => {
    const canvas = document.createElement('canvas');
    try {
      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Không tạo được canvas 2D');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, widthPx, heightPx);
      ctx.drawImage(img, 0, 0, widthPx, heightPx);
      return { bytes: dataUrlToPngBytes(canvas.toDataURL('image/png')), widthPx, heightPx };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  });
}
