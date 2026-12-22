// Đọc bản vẽ ba lượt: chữ để bỏ trang không phải cửa, cả trang để tìm cửa, rồi ảnh cắt nét cao của từng cửa. Các lượt song song có giới hạn
import { isAxiosError } from 'axios';
import { DRAWING_DETAIL_CONCURRENCY, DRAWING_OVERVIEW_CONCURRENCY } from '@/config/assistant';
import type { AssistantDrawingBox, AssistantDrawingPageType, AssistantDrawingReadPayload } from '@/types';
import { classifyDrawingPages } from './drawing-text';
import { callRead, errorCode, isConnectionFailure } from './drawing-call';
import { defaultDrawingRange, isValidDrawingRange, type DrawingPageRange } from './drawing-range';
import { openDrawing, renderPageJpeg, sha256Hex } from './drawing-render';
import { runPool } from './run-pool';

export interface DrawingProgress {
  phase: 'preparing' | 'text' | 'overview' | 'detail';
  current: number;
  total: number;
}

export interface DrawingReadOutcome {
  readCount: number;
  failedPages: number[];
  totalPages: number;
  /** Khoảng trang đã đọc */
  range: DrawingPageRange;
  /** Số trang đã đọc xong ở lượt tổng quan, theo loại trang */
  pageTypeCounts: Record<AssistantDrawingPageType, number>;
  /** Trang đã bỏ qua vì chữ cho thấy không phải bản vẽ cửa (loại `other`) */
  skippedPages: number[];
}

/** Lỗi mà trang nào gửi tiếp cũng vấp: dừng hẳn thay vì bỏ qua */
const FATAL_STATUSES = [401, 403, 404, 503];
/** Số trang liền nhau mất mạng/máy chủ lỗi 5xx thì dừng hẳn */
const MAX_CONNECTION_FAILURES = 3;

/** Mất kết nối hoặc máy chủ lỗi liên tiếp: báo thẳng cho người dùng thay vì "không đọc được trang" */
export class DrawingConnectionError extends Error {
  constructor() {
    super('Mất kết nối hoặc máy chủ đang lỗi, chưa đọc xong bản vẽ. Bạn thử lại sau.');
    this.name = 'DrawingConnectionError';
  }
}

type ErrorBody = { details?: { code?: string } | unknown[] };

function isFatal(error: unknown): boolean {
  if (!isAxiosError<ErrorBody>(error) || !error.response) return false;
  const { status, data } = error.response;
  if (FATAL_STATUSES.includes(status)) return true;
  // 429 ảnh đang được đọc ở tab khác thì bỏ qua trang; hết hạn mức mới dừng hẳn
  if (status === 429) return errorCode(data) === 'ASSISTANT_QUOTA_EXCEEDED';
  // 422 khác (dữ liệu của riêng ảnh đó) thì chỉ bỏ qua trang
  return status === 422 && errorCode(data) === 'MODEL_NO_VISION';
}

interface Options {
  projectId: number;
  signal: AbortSignal;
  onProgress: (progress: DrawingProgress) => void;
  /** Mặc định: cả tệp nếu không quá số trang gửi model */
  pageRange?: DrawingPageRange;
  /** Đọc cả trang đã bị lọc bỏ theo chữ (người dùng bấm "Đọc thêm") */
  includeSkipped?: boolean;
}

type PageMeta = Pick<AssistantDrawingReadPayload, 'projectId' | 'fileHash' | 'fileName'>;
interface DoorBox {
  pageNumber: number;
  box: AssistantDrawingBox;
}

/** Gói một lần đọc: trang lỗi (không phải lỗi dừng hẳn) vào `failed`; mất kết nối liên tiếp thì ném `DrawingConnectionError` */
function createAttempt(failed: Set<number>, onRead: () => void) {
  let connectionFailures = 0; // đếm theo thứ tự hoàn tất; mọi cập nhật chạy đồng bộ nên an toàn khi song song
  return async (signal: AbortSignal, pageNumber: number, run: () => Promise<void>) => {
    signal.throwIfAborted();
    try {
      await run();
      onRead();
      connectionFailures = 0;
    } catch (error) {
      if (signal.aborted || isFatal(error)) throw error;
      connectionFailures = isConnectionFailure(error) ? connectionFailures + 1 : 0;
      if (connectionFailures >= MAX_CONNECTION_FAILURES) throw new DrawingConnectionError();
      failed.add(pageNumber);
    }
  };
}

export async function readDrawing(file: File, { projectId, signal, onProgress, pageRange, includeSkipped }: Options): Promise<DrawingReadOutcome> {
  onProgress({ phase: 'preparing', current: 0, total: 0 });
  const data = await file.arrayBuffer();
  const fileHash = await sha256Hex(data); // băm trước: pdf.js chuyển vùng nhớ sang worker
  const pdf = await openDrawing(data);
  try {
    const range = pageRange ?? defaultDrawingRange(pdf.numPages);
    if (!isValidDrawingRange(range, pdf.numPages)) throw new RangeError('Khoảng trang không hợp lệ');
    const rangePages = Array.from({ length: range.to - range.from + 1 }, (_, index) => range.from + index);
    const meta: PageMeta = { projectId, fileHash, fileName: file.name };
    const failed = new Set<number>();
    const pageTypeCounts: Record<AssistantDrawingPageType, number> = { schedule: 0, detail: 0, plan: 0, other: 0, unknown: 0 };
    let readCount = 0;
    const attempt = createAttempt(failed, () => {
      readCount += 1;
    });

    // Lượt chữ: lỗi gì cũng chỉ làm mất bộ lọc, đọc ảnh toàn bộ như cũ
    let skippedPages: number[] = [];
    if (!includeSkipped) {
      onProgress({ phase: 'text', current: 0, total: rangePages.length });
      const types = await classifyDrawingPages(pdf, rangePages, { projectId, fileHash }, signal, (current, total) =>
        onProgress({ phase: 'text', current, total }),
      );
      skippedPages = rangePages.filter((pageNumber) => types.get(pageNumber) === 'other');
    }
    const skipped = new Set(skippedPages);
    const pages = rangePages.filter((pageNumber) => !skipped.has(pageNumber));

    const details: DoorBox[] = [];
    let overviewDone = 0;
    onProgress({ phase: 'overview', current: 0, total: pages.length });
    await runPool(
      pages,
      DRAWING_OVERVIEW_CONCURRENCY,
      async (pageNumber, inner) => {
        await attempt(inner, pageNumber, async () => {
          const page = await pdf.getPage(pageNumber);
          const image = await renderPageJpeg(page);
          page.cleanup();
          const result = await callRead({ ...meta, pageNumber, kind: 'overview' }, image, inner);
          pageTypeCounts[result.pageType ?? 'other'] += 1;
          if (result.pageType === 'detail') details.push(...result.boxes.map((box) => ({ pageNumber, box })));
        });
        overviewDone += 1;
        onProgress({ phase: 'overview', current: overviewDone, total: pages.length });
      },
      signal,
    );
    details.sort((a, b) => a.pageNumber - b.pageNumber); // song song nên thứ tự hoàn tất lộn xộn

    let detailDone = 0;
    onProgress({ phase: 'detail', current: 0, total: details.length });
    await runPool(
      details,
      DRAWING_DETAIL_CONCURRENCY,
      async ({ pageNumber, box }, inner) => {
        await attempt(inner, pageNumber, async () => {
          const page = await pdf.getPage(pageNumber);
          const image = await renderPageJpeg(page, box.box);
          page.cleanup();
          await callRead({ ...meta, pageNumber, kind: 'detail', code: box.code }, image, inner);
        });
        detailDone += 1;
        onProgress({ phase: 'detail', current: detailDone, total: details.length });
      },
      signal,
    );
    return { readCount, failedPages: [...failed].sort((a, b) => a - b), totalPages: pdf.numPages, range, pageTypeCounts, skippedPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
