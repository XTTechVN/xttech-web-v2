// Nhiều bản vẽ in tờ nằm ngang vào trang đứng mà không khai `/Rotate`: theo chiều chữ để dựng trang cho đúng chiều
import type { PDFPageProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { DRAWING_TEXT_MAX_ITEMS_PER_PAGE, DRAWING_TEXT_PAGE_TIMEOUT_MS } from '@/config/assistant';

/** Ít chữ hơn thì không đủ căn cứ (trang quét ảnh, trang gần như trống) */
const MIN_CHARS = 100;
/** Một hướng chữ phải chiếm ít nhất ngần này mới xoay: bản vẽ đúng chiều vẫn có kích thước ghi dọc */
const DOMINANT_SHARE = 0.7;

const rotations = new WeakMap<PDFPageProxy, Promise<number>>();

export const isTextItem = (item: unknown): item is TextItem => typeof item === 'object' && item !== null && 'str' in item;

/** Góc `rotation` truyền cho `getViewport` để phần lớn chữ nằm ngang; không chắc thì giữ góc sẵn có của trang */
export function textRotation(pageRotate: number, items: Pick<TextItem, 'str' | 'transform'>[]): number {
  const chars = [0, 0, 0, 0]; // số ký tự theo hướng chữ trên màn hình: 0, 90, 180, 270 độ theo chiều kim đồng hồ
  for (const { str, transform } of items) {
    const [a, b] = transform;
    const angle = pageRotate - (Math.atan2(b, a) * 180) / Math.PI;
    chars[((Math.round(angle / 90) % 4) + 4) % 4] += str.trim().length;
  }
  const total = chars.reduce((sum, count) => sum + count, 0);
  const quarter = chars.findIndex((count) => count >= total * DOMINANT_SHARE);
  if (total < MIN_CHARS || quarter <= 0) return pageRotate;
  return (pageRotate + 360 - quarter * 90) % 360;
}

async function readRotation(page: PDFPageProxy): Promise<number> {
  const reader = page.streamTextContent().getReader();
  const stop = () => reader.cancel().catch(() => undefined);
  const timer = setTimeout(stop, DRAWING_TEXT_PAGE_TIMEOUT_MS); // trang vector nặng: quyết theo phần đã đọc
  const items: TextItem[] = [];
  try {
    while (items.length < DRAWING_TEXT_MAX_ITEMS_PER_PAGE) {
      const { done, value } = await reader.read();
      if (done) break;
      items.push(...(value.items as unknown[]).filter(isTextItem));
    }
  } catch {
    // không đọc được chữ: xét theo phần đã có
  } finally {
    clearTimeout(timer);
    stop();
  }
  return textRotation(page.rotate, items);
}

/** `textRotation` của một trang, nhớ lại vì mỗi cửa trên trang lại dựng một ảnh cắt */
export function uprightRotation(page: PDFPageProxy): Promise<number> {
  let rotation = rotations.get(page);
  if (!rotation) {
    rotation = readRotation(page);
    rotations.set(page, rotation);
  }
  return rotation;
}
