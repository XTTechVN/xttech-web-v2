import toast from 'react-hot-toast';
import { isImageMime } from './chat-file';
import { loadCanvas } from './chat-image';

/** Ảnh trong lần dán. Trả rỗng khi clipboard còn kèm chữ thật (ví dụ chép ô từ Excel): khi đó dán chữ như thường */
export function pastedImages(data: DataTransfer): File[] {
  const images = Array.from(data.files).filter((f) => isImageMime(f.type));
  // Chép tệp từ trình quản lý tệp thì phần chữ chỉ là tên hoặc đường dẫn của chính các tệp đó
  const lines = data.getData('text/plain').split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.every((line) => images.some((f) => line.endsWith(f.name))) ? images : [];
}

/** Trình duyệt chép được ảnh không (cần HTTPS hoặc localhost) */
export const canCopyImage = () => typeof window !== 'undefined' && window.isSecureContext && typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

/** Clipboard chỉ nhận chắc chắn PNG; ảnh động chỉ còn khung hình đầu */
async function toPng(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;
  const canvas = await loadCanvas(blob, Infinity);
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!png) throw new Error('Không đổi được ảnh sang PNG');
  return png;
}

/** Chép ảnh vào clipboard và báo kết quả. Gọi thẳng trong cú bấm: Safari chỉ cho ghi khi `write` chạy ngay, ảnh đưa vào dạng Promise */
export async function copyImage(load: () => Promise<Blob>): Promise<void> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': load().then(toPng) })]);
    toast.success('Đã sao chép ảnh');
  } catch {
    toast.error('Không sao chép được ảnh, hãy dùng "Tải về"');
  }
}
