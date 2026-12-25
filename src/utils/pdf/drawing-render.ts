// Mở bản vẽ PDF tại trình duyệt và dựng ảnh JPEG cho từng trang hoặc từng vùng cửa (tệp không tải lên máy chủ)
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { DRAWING_CROP_MARGIN, DRAWING_IMAGE_MAX_BYTES, DRAWING_IMAGE_MAX_SIDE } from '@/config/assistant';
import { uprightRotation } from './page-orientation';
import { PDF_WORKER_SRC } from './worker';

/** Khổ A3 tính bằng điểm PDF, chừa sai số làm tròn */
const A3_LONG_PT = 1200;
const A3_SHORT_PT = 850;
/** Vùng cắt rất nhỏ cũng không phóng quá mức này */
const MAX_CROP_SCALE = 8;
const JPEG_QUALITIES = [0.85, 0.7, 0.55, 0.4];

/** `box` theo phần nghìn (0..1000) của ảnh cả trang: [x0, y0, x1, y1] */
export type PageBox = [number, number, number, number];

export async function openDrawing(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await import('pdfjs-dist'); // chỉ nạp ở trình duyệt, khi thật sự cần
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  return pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
}

export async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Trang đầu lớn hơn A3 thì nhiều khả năng là bản vẽ; kèm tổng số trang */
export async function inspectDrawing(file: File): Promise<{ large: boolean; numPages: number }> {
  const pdf = await openDrawing(await file.arrayBuffer());
  try {
    const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
    return { large: Math.max(width, height) > A3_LONG_PT || Math.min(width, height) > A3_SHORT_PT, numPages: pdf.numPages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không dựng được ảnh trang'))), 'image/jpeg', quality);
  });

/** Ảnh đã xoay đúng chiều, cạnh tối đa `DRAWING_IMAGE_MAX_SIDE`; có `box` thì chỉ dựng vùng đó (kèm lề) ở độ nét cao */
export async function renderPageJpeg(page: PDFPageProxy, box?: PageBox): Promise<Blob> {
  const rotation = await uprightRotation(page);
  const base = page.getViewport({ scale: 1, rotation });
  const [x0, y0, x1, y1] = box ?? [0, 0, 1000, 1000];
  const margin = box ? DRAWING_CROP_MARGIN : 0;
  const clamp = (value: number) => Math.min(1000, Math.max(0, value)) / 1000;
  const left = clamp(Math.min(x0, x1) - margin) * base.width;
  const top = clamp(Math.min(y0, y1) - margin) * base.height;
  const width = clamp(Math.max(x0, x1) + margin) * base.width - left;
  const height = clamp(Math.max(y0, y1) + margin) * base.height - top;
  if (width < 1 || height < 1) throw new Error('Vùng cắt rỗng');

  const fit = DRAWING_IMAGE_MAX_SIDE / Math.max(width, height);
  const scale = box ? Math.min(fit, MAX_CROP_SCALE) : fit;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  try {
    await page.render({
      canvas,
      viewport: page.getViewport({ scale, rotation }),
      transform: [1, 0, 0, 1, -left * scale, -top * scale],
      background: '#ffffff',
      intent: 'print', // không chờ khung hình: vẫn chạy khi tab bị ẩn
    }).promise;
    for (const quality of JPEG_QUALITIES) {
      const blob = await toJpeg(canvas, quality);
      if (blob.size <= DRAWING_IMAGE_MAX_BYTES) return blob;
    }
    throw new Error('Ảnh trang quá lớn');
  } finally {
    canvas.width = 0; // trả bộ nhớ ngay, không chờ dọn rác
    canvas.height = 0;
  }
}
