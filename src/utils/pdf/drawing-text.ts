// Giai đoạn chữ của việc đọc bản vẽ: lấy lớp chữ từng trang, gửi theo lô để máy chủ phân loại trang (không tốn hạn mức ảnh)
import { isAxiosError } from 'axios';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { createDrawingTexts } from '@/actions/assistant';
import {
  DRAWING_TEXT_CALL_TIMEOUT_MS,
  DRAWING_TEXT_EXTRACT_CONCURRENCY,
  DRAWING_TEXT_MAX_ITEMS_PER_REQUEST,
  DRAWING_TEXT_MAX_PAGES_PER_REQUEST,
  DRAWING_TEXT_RATE_LIMIT_RETRIES,
  DRAWING_TEXT_RATE_LIMIT_WAIT_MS,
} from '@/config/assistant';
import type { AssistantDrawingPageType, AssistantDrawingTextPage, AssistantDrawingTextView } from '@/types';
import { isConnectionFailure } from './drawing-call';
import { extractPageText } from './page-text';
import { runPool } from './run-pool';

interface TextMeta {
  projectId: number;
  fileHash: string;
}

/** Chia trang thành lô: tối đa 25 trang và 12.000 đoạn chữ mỗi yêu cầu */
export function batchTextPages(pages: AssistantDrawingTextPage[]): AssistantDrawingTextPage[][] {
  const batches: AssistantDrawingTextPage[][] = [];
  let current: AssistantDrawingTextPage[] = [];
  let items = 0;
  for (const page of pages) {
    const full =
      current.length >= DRAWING_TEXT_MAX_PAGES_PER_REQUEST || items + page.items.length > DRAWING_TEXT_MAX_ITEMS_PER_REQUEST;
    if (current.length && full) {
      batches.push(current);
      current = [];
      items = 0;
    }
    current.push(page);
    items += page.items.length;
  }
  if (current.length) batches.push(current);
  return batches;
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });

/** Một lô: mất kết nối/5xx thử lại 1 lần, 429 chờ rồi thử tiếp; lỗi khác ném ra cho nơi gọi bỏ qua giai đoạn chữ */
async function sendBatch(meta: TextMeta, pages: AssistantDrawingTextPage[], signal: AbortSignal): Promise<AssistantDrawingTextView[]> {
  let retriedConnection = false;
  let rateRetries = 0;
  for (;;) {
    signal.throwIfAborted();
    try {
      return await createDrawingTexts({ ...meta, pages }, AbortSignal.any([signal, AbortSignal.timeout(DRAWING_TEXT_CALL_TIMEOUT_MS)]));
    } catch (error) {
      if (signal.aborted) throw error;
      if (isAxiosError(error) && error.response?.status === 429 && rateRetries < DRAWING_TEXT_RATE_LIMIT_RETRIES) {
        rateRetries += 1;
        await sleep(DRAWING_TEXT_RATE_LIMIT_WAIT_MS, signal);
      } else if (isConnectionFailure(error) && !retriedConnection) {
        retriedConnection = true;
      } else {
        throw error;
      }
    }
  }
}

/**
 * Loại từng trang theo chữ. Mọi lỗi (quyền, mạng, 429 kéo dài, PDF scan không có chữ) chỉ làm trang đó không có loại
 * (thiếu trong kết quả) để nơi gọi đọc ảnh như cũ. Chỉ ném khi người dùng hủy.
 */
export async function classifyDrawingPages(
  pdf: PDFDocumentProxy,
  pageNumbers: number[],
  meta: TextMeta,
  signal: AbortSignal,
  onProgress: (done: number, total: number) => void,
): Promise<Map<number, AssistantDrawingPageType>> {
  const result = new Map<number, AssistantDrawingPageType>();
  try {
    const extracted: AssistantDrawingTextPage[] = [];
    let done = 0;
    await runPool(
      pageNumbers,
      DRAWING_TEXT_EXTRACT_CONCURRENCY,
      async (pageNumber) => {
        try {
          const page = await pdf.getPage(pageNumber);
          const items = await extractPageText(page, signal);
          if (items) extracted.push({ pageNumber, items });
        } catch {
          // trang không lấy được chữ: bỏ qua, vẫn đọc ảnh
        }
        done += 1;
        onProgress(done, pageNumbers.length);
      },
      signal,
    );
    extracted.sort((a, b) => a.pageNumber - b.pageNumber);
    for (const batch of batchTextPages(extracted)) {
      try {
        for (const view of await sendBatch(meta, batch, signal)) result.set(view.pageNumber, view.pageType);
      } catch (error) {
        if (signal.aborted) throw error;
        // lô lỗi: các trang của lô không có loại
      }
    }
  } catch (error) {
    if (signal.aborted) throw error;
  }
  return result;
}
