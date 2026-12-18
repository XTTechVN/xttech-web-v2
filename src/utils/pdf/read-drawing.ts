// Đọc bản vẽ hai lượt: cả trang để tìm cửa, rồi ảnh cắt nét cao của từng cửa. Lượt 1 tuần tự, lượt 2 song song có giới hạn
import { isAxiosError } from 'axios';
import { createDrawingRead } from '@/actions/assistant';
import { DRAWING_DETAIL_CONCURRENCY, DRAWING_MAX_PAGES } from '@/config/assistant';
import type { AssistantDrawingBox } from '@/types';
import { openDrawing, renderPageJpeg, sha256Hex } from './drawing-render';

export interface DrawingProgress {
  phase: 'preparing' | 'overview' | 'detail';
  current: number;
  total: number;
}

export interface DrawingReadOutcome {
  readCount: number;
  failedPages: number[];
  totalPages: number;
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

function errorCode(data: ErrorBody | undefined): string | undefined {
  const details = data?.details;
  return details && !Array.isArray(details) ? details.code : undefined;
}

function isFatal(error: unknown): boolean {
  if (!isAxiosError<ErrorBody>(error) || !error.response) return false;
  const { status, data } = error.response;
  if (FATAL_STATUSES.includes(status)) return true;
  // 429 ảnh đang được đọc ở tab khác thì bỏ qua trang; hết hạn mức mới dừng hẳn
  if (status === 429) return errorCode(data) === 'ASSISTANT_QUOTA_EXCEEDED';
  // 422 khác (dữ liệu của riêng ảnh đó) thì chỉ bỏ qua trang
  return status === 422 && errorCode(data) === 'MODEL_NO_VISION';
}

/** Không có phản hồi (mất mạng) hoặc 5xx */
function isConnectionFailure(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  return !error.response || error.response.status >= 500;
}

interface Options {
  projectId: number;
  signal: AbortSignal;
  onProgress: (progress: DrawingProgress) => void;
}

export async function readDrawing(file: File, { projectId, signal, onProgress }: Options): Promise<DrawingReadOutcome> {
  onProgress({ phase: 'preparing', current: 0, total: 0 });
  const data = await file.arrayBuffer();
  const fileHash = await sha256Hex(data); // băm trước: pdf.js chuyển vùng nhớ sang worker
  const pdf = await openDrawing(data);
  const failed = new Set<number>();
  const meta = { projectId, fileHash, fileName: file.name };
  let readCount = 0;
  let connectionFailures = 0;

  const attemptWith = async (abortSignal: AbortSignal, pageNumber: number, run: () => Promise<void>) => {
    abortSignal.throwIfAborted();
    try {
      await run();
      readCount += 1;
      connectionFailures = 0;
    } catch (error) {
      if (abortSignal.aborted) throw error;
      if (isFatal(error)) throw error;
      connectionFailures = isConnectionFailure(error) ? connectionFailures + 1 : 0;
      if (connectionFailures >= MAX_CONNECTION_FAILURES) throw new DrawingConnectionError();
      failed.add(pageNumber);
    }
  };
  const attempt = (pageNumber: number, run: () => Promise<void>) => attemptWith(signal, pageNumber, run);

  try {
    const total = Math.min(pdf.numPages, DRAWING_MAX_PAGES);
    const details: Array<{ pageNumber: number; box: AssistantDrawingBox }> = [];
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      onProgress({ phase: 'overview', current: pageNumber, total });
      await attempt(pageNumber, async () => {
        const page = await pdf.getPage(pageNumber);
        const image = await renderPageJpeg(page);
        const result = await createDrawingRead({ ...meta, pageNumber, kind: 'overview' }, image, signal);
        if (result.pageType === 'detail') details.push(...result.boxes.map((box) => ({ pageNumber, box })));
        page.cleanup();
      });
    }
    // Lượt 2 song song: lỗi dừng hẳn hủy các yêu cầu còn bay qua `inner`
    const inner = new AbortController();
    const forwardAbort = () => inner.abort(signal.reason);
    signal.addEventListener('abort', forwardAbort);
    let fatalError: unknown;
    let done = 0;
    let next = 0;
    onProgress({ phase: 'detail', current: 0, total: details.length });
    const worker = async () => {
      while (next < details.length && !inner.signal.aborted) {
        const { pageNumber, box } = details[next++];
        try {
          await attemptWith(inner.signal, pageNumber, async () => {
            const page = await pdf.getPage(pageNumber);
            const image = await renderPageJpeg(page, box.box);
            await createDrawingRead({ ...meta, pageNumber, kind: 'detail', code: box.code }, image, inner.signal);
          });
          done += 1;
          onProgress({ phase: 'detail', current: done, total: details.length });
        } catch (error) {
          if (fatalError === undefined) fatalError = error;
          inner.abort(error);
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(DRAWING_DETAIL_CONCURRENCY, details.length) }, worker));
    } finally {
      signal.removeEventListener('abort', forwardAbort);
    }
    if (signal.aborted) throw signal.reason;
    if (fatalError !== undefined) throw fatalError;
    return { readCount, failedPages: [...failed].sort((a, b) => a - b), totalPages: pdf.numPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
