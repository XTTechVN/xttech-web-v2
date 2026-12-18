import { loadCanvas } from '@/utils/chat-image';

export interface CompressImageOptions {
  /** Cạnh dài tối đa (px) */
  maxSide?: number;
  quality?: number;
  /** Tệp nhỏ hơn ngưỡng này thì giữ nguyên */
  minBytes?: number;
}

/** Ảnh trình duyệt giải mã và nén lại được (GIF/SVG động hoặc vector, HEIC không giải mã được thì bỏ qua) */
const COMPRESSIBLE = /^image\/(png|jpe?g|webp|bmp)$/;

/** Canvas có điểm ảnh trong suốt không (PNG trong suốt không được đổi sang JPEG) */
function hasAlpha(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

/**
 * Nén ảnh ở máy trước khi tải lên: thu nhỏ cạnh dài, giữ chiều EXIF, xuất JPEG (hoặc WebP nếu có trong suốt).
 * Luôn trả `File`; bỏ qua hoặc gặp lỗi thì trả nguyên bản gốc, kết quả không nhỏ hơn cũng trả bản gốc.
 */
export async function compressImage(file: File, options: CompressImageOptions = {}): Promise<File> {
  const { maxSide = 2560, quality = 0.82, minBytes = 500 * 1024 } = options;
  if (!COMPRESSIBLE.test(file.type) || file.size < minBytes) return file;
  try {
    const canvas = await loadCanvas(file, maxSide);
    const alpha = file.type === 'image/png' || file.type === 'image/webp' ? hasAlpha(canvas) : false;
    const type = alpha ? 'image/webp' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob || blob.type !== type || blob.size >= file.size) return file;
    const ext = type === 'image/jpeg' ? 'jpg' : 'webp';
    const name = file.name.replace(/\.[^.]+$/, '') || 'anh';
    return new File([blob], `${name}.${ext}`, { type, lastModified: file.lastModified });
  } catch {
    return file;
  }
}

/**
 * Nén mọi tệp ảnh trong FormData (video, PDF, tài liệu, tệp mã hóa giữ nguyên).
 * Trả chính FormData cũ nếu không có gì đổi; ngược lại trả bản mới giữ đúng thứ tự trường.
 */
export async function compressFormDataImages(form: FormData, options?: CompressImageOptions): Promise<FormData> {
  const entries = Array.from(form.entries());
  if (!entries.some(([, v]) => v instanceof File && COMPRESSIBLE.test(v.type))) return form;
  const next = new FormData();
  for (const [key, value] of entries) {
    if (value instanceof File) {
      const out = await compressImage(value, options);
      next.append(key, out, out.name);
    }
    else next.append(key, value);
  }
  return next;
}
