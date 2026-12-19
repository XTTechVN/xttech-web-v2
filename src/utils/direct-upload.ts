import AwsS3 from '@uppy/aws-s3';
import Uppy from '@uppy/core';
import { UPLOAD_MAX_PARALLEL_PARTS, UPLOAD_MODE, UPLOAD_RETRY_DELAYS_MS } from '@/config/upload';
import type { DirectUploadSession, UploadedPart, UploadPartUrl } from '@/types';

/** Tải thẳng lên kho lỗi (mạng/CORS/HTTP/thiếu ETag): nơi gọi có thể lùi về đường qua API */
export class DirectUploadTransferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DirectUploadTransferError';
  }
}

export interface DirectUploadOptions {
  data: Blob;
  fileName: string;
  session: DirectUploadSession;
  /** Xin URL ký cho các phần (tối đa 20 số mỗi lần) */
  signParts: (uploadId: string, partNumbers: number[]) => Promise<UploadPartUrl[]>;
  /** Tiến độ 0-100 */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

const SIGN_BATCH = 20;

const abortError = () => new DOMException('Đã hủy tải lên', 'AbortError');

/** Chia tệp đúng `partSize` (phần cuối nhỏ hơn) */
export function splitParts(size: number, partSize: number): { partNumber: number; start: number; end: number }[] {
  const parts: { partNumber: number; start: number; end: number }[] = [];
  for (let start = 0, n = 1; start < size; start += partSize, n++) {
    parts.push({ partNumber: n, start, end: Math.min(start + partSize, size) });
  }
  return parts;
}

/**
 * Tải tệp thẳng lên MinIO bằng link ký tạm, KHÔNG gửi token/cookie.
 * - mode `post`: Uppy (`@uppy/aws-s3`, POST policy).
 * - mode `multipart`: hàng đợi riêng (Uppy 6 tự mở phiên multipart qua S3, không gắn được phiên do máy chủ mở),
 *   chia đúng `partSize` của máy chủ, ≤ 4 phần song song, PUT từng phần, mỗi phần thử lại tối đa 3 lần.
 * Trả danh sách phần (mode `multipart`) hoặc null (mode `post`) để gửi ở bước complete.
 * Mọi lỗi truyền tải ném `DirectUploadTransferError`; hủy bằng `signal` ném AbortError.
 */
export async function uploadDirect(options: DirectUploadOptions): Promise<UploadedPart[] | null> {
  options.signal?.throwIfAborted();
  const { session } = options;
  if (session.mode === UPLOAD_MODE.post) {
    if (!session.post) throw new DirectUploadTransferError('Thiếu thông tin POST');
    await uploadByPost(options, session.post);
    return null;
  }
  return uploadByParts(options);
}

async function uploadByPost(options: DirectUploadOptions, post: NonNullable<DirectUploadSession['post']>): Promise<void> {
  const { data, fileName, signal, onProgress } = options;
  const uppy = new Uppy({ autoProceed: false, allowMultipleUploadBatches: false });
  uppy.use(AwsS3, {
    shouldUseMultipart: false,
    limit: 1,
    generateObjectKey: () => post.fields.key ?? fileName,
    signRequest: () => ({ url: post.url, fields: post.fields, key: post.fields.key }),
  });
  const onAbort = () => uppy.cancelAll();
  signal?.addEventListener('abort', onAbort);
  try {
    uppy.on('upload-progress', (_file, progress) => {
      if (progress.bytesTotal) onProgress?.(Math.round((progress.bytesUploaded / progress.bytesTotal) * 100));
    });
    uppy.addFile({ name: fileName, type: data.type || 'application/octet-stream', data });
    const result = await uppy.upload();
    signal?.throwIfAborted();
    if (!result || result.failed?.length || !result.successful?.length) throw new DirectUploadTransferError('Tải lên kho thất bại');
    onProgress?.(100);
  } catch (error) {
    if (signal?.aborted) throw abortError();
    if (error instanceof DirectUploadTransferError) throw error;
    throw new DirectUploadTransferError('Tải lên kho thất bại');
  } finally {
    signal?.removeEventListener('abort', onAbort);
    uppy.destroy();
  }
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(timer), reject(abortError())), { once: true });
  });

/** PUT một phần (không header thêm, không token), trả ETag */
function putPart(url: string, chunk: Blob, onBytes: (loaded: number) => void, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.withCredentials = false;
    xhr.upload.onprogress = (e) => onBytes(e.loaded);
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new DirectUploadTransferError(`Kho trả lỗi ${xhr.status}`));
      const etag = xhr.getResponseHeader('ETag');
      if (!etag) return reject(new DirectUploadTransferError('Không đọc được ETag (MinIO chưa expose header ETag)'));
      resolve(etag);
    };
    xhr.onerror = () => reject(new DirectUploadTransferError('Lỗi mạng khi tải phần lên kho'));
    xhr.ontimeout = xhr.onerror;
    const onAbort = () => (xhr.abort(), reject(abortError()));
    signal?.addEventListener('abort', onAbort, { once: true });
    xhr.onloadend = () => signal?.removeEventListener('abort', onAbort);
    xhr.send(chunk);
  });
}

async function uploadByParts(options: DirectUploadOptions): Promise<UploadedPart[]> {
  // Một phần lỗi thì hủy các phần đang bay
  const inner = new AbortController();
  const signal = inner.signal;
  const outer = options.signal;
  const forward = () => inner.abort();
  if (outer?.aborted) forward();
  outer?.addEventListener('abort', forward, { once: true });
  try {
    return await transferParts(options, signal, inner);
  } finally {
    outer?.removeEventListener('abort', forward);
  }
}

async function transferParts(options: DirectUploadOptions, signal: AbortSignal, inner: AbortController): Promise<UploadedPart[]> {
  const { data, session, signParts, onProgress } = options;
  const { partSize, partCount } = session;
  if (!partSize || partSize < 1) throw new DirectUploadTransferError('Thiếu partSize');
  const chunks = splitParts(data.size, partSize);
  if (partCount != null && chunks.length !== partCount) throw new DirectUploadTransferError('Số phần không khớp máy chủ');

  const urls = new Map<number, string>();
  for (let i = 0; i < chunks.length; i += SIGN_BATCH) {
    const numbers = chunks.slice(i, i + SIGN_BATCH).map((c) => c.partNumber);
    for (const p of await signParts(session.uploadId, numbers)) urls.set(p.partNumber, p.url);
  }

  const loaded = new Map<number, number>();
  const report = () => {
    let sum = 0;
    for (const v of loaded.values()) sum += v;
    onProgress?.(Math.min(100, Math.round((sum / data.size) * 100)));
  };
  const results: UploadedPart[] = [];
  const queue = [...chunks];
  const worker = async () => {
    for (let chunk = queue.shift(); chunk; chunk = queue.shift()) {
      const url = urls.get(chunk.partNumber);
      if (!url) throw new DirectUploadTransferError('Thiếu URL ký cho phần');
      const blob = data.slice(chunk.start, chunk.end);
      let etag = '';
      for (let attempt = 0; ; attempt++) {
        signal?.throwIfAborted();
        try {
          etag = await putPart(url, blob, (n) => (loaded.set(chunk.partNumber, n), report()), signal);
          break;
        } catch (error) {
          if (signal?.aborted || attempt >= UPLOAD_RETRY_DELAYS_MS.length - 1) throw error;
          loaded.set(chunk.partNumber, 0);
          await sleep(UPLOAD_RETRY_DELAYS_MS[attempt + 1], signal);
        }
      }
      loaded.set(chunk.partNumber, chunk.end - chunk.start);
      report();
      results.push({ partNumber: chunk.partNumber, etag });
    }
  };
  const workers = Array.from({ length: Math.min(UPLOAD_MAX_PARALLEL_PARTS, chunks.length) }, () => worker());
  try {
    await Promise.all(workers);
  } catch (error) {
    queue.length = 0;
    inner.abort();
    if (options.signal?.aborted) throw abortError();
    throw error;
  }
  return results.sort((a, b) => a.partNumber - b.partNumber);
}
