// Lấy lớp chữ của một trang PDF (pdf.js getTextContent) về dạng máy chủ nhận: vị trí 1/10000 trang, góc chữ theo độ
import type { PDFPageProxy } from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import {
  DRAWING_TEXT_ITEM_MAX_CHARS,
  DRAWING_TEXT_MAX_ITEMS_PER_PAGE,
  DRAWING_TEXT_PAGE_TIMEOUT_MS,
} from '@/config/assistant';
import type { AssistantDrawingTextItem } from '@/types';
import { isTextItem, textRotation } from './page-orientation';

const COORD_UNIT = 10000;
const COORD_MIN = -COORD_UNIT;
const COORD_MAX = 2 * COORD_UNIT;

const clampCoord = (value: number) => Math.min(COORD_MAX, Math.max(COORD_MIN, Math.round(value)));

/**
 * Các đoạn chữ của trang theo thứ tự pdf.js trả về. `null` khi không đủ tin cậy để phân loại: quá hạn (trang vector nặng)
 * hoặc vượt giới hạn số đoạn (phần đuôi bị cắt có thể chứa tiêu đề cửa, gửi phần đầu dễ loại nhầm) => vẫn đọc ảnh.
 * Trang không có chữ (bản scan) trả mảng rỗng.
 */
export async function extractPageText(page: PDFPageProxy, signal?: AbortSignal): Promise<AssistantDrawingTextItem[] | null> {
  const reader = page.streamTextContent().getReader();
  let timedOut = false;
  let aborted = false;
  const stop = () => reader.cancel().catch(() => undefined); // dừng hẳn việc trích chữ ngầm
  const timer = setTimeout(() => {
    timedOut = true;
    stop();
  }, DRAWING_TEXT_PAGE_TIMEOUT_MS);
  const onAbort = () => {
    aborted = true;
    stop();
  };
  if (signal?.aborted) onAbort();
  else signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const found: TextItem[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (timedOut || aborted) return null;
      if (done) break;
      for (const raw of value.items) {
        if (!isTextItem(raw) || !raw.str.trim()) continue;
        if (found.length >= DRAWING_TEXT_MAX_ITEMS_PER_PAGE) {
          await reader.cancel().catch(() => undefined);
          return null;
        }
        found.push(raw);
      }
    }
    // tọa độ và góc chữ tính trên trang đã xoay đúng chiều, khớp với ảnh gửi đi
    const viewport = page.getViewport({ scale: 1, rotation: textRotation(page.rotate, found) });
    return found.map((raw) => {
      const [a, b, , , e, f] = raw.transform;
      const [px, py] = viewport.convertToViewportPoint(e, f);
      const [qx, qy] = viewport.convertToViewportPoint(e + a, f + b);
      return {
        text: raw.str.trim().slice(0, DRAWING_TEXT_ITEM_MAX_CHARS),
        x: clampCoord((px / viewport.width) * COORD_UNIT),
        y: clampCoord((py / viewport.height) * COORD_UNIT),
        a: Math.round((Math.atan2(qy - py, qx - px) * 180) / Math.PI),
      };
    });
  } catch (error) {
    if (timedOut || aborted) return null;
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    stop(); // lỗi bất kỳ (getViewport...) không để luồng treo; cancel trên luồng đã đóng vô hại
    page.cleanup();
  }
}
