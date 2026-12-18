/** Hàm thuần cho trình sửa ảnh trước khi gửi (canvas, không đụng React) */

const MAX_SIDE = 2560;

export type Point = { x: number; y: number };
/** Nét vẽ theo toạ độ và cỡ của ảnh gốc (không phụ thuộc kích thước hiển thị) */
export type Stroke = { color: string; size: number; points: Point[] };
export type Rect = { x: number; y: number; w: number; h: number };

/** Ảnh gif có thể động nên không sửa; còn lại sửa được */
export const isEditableImage = (mime: string) => /^image\/(png|jpe?g|webp)$/.test(mime);

/** Đưa ảnh vào canvas (theo chiều EXIF, thu nhỏ nếu cạnh dài quá 2560px để đỡ nặng máy) */
export async function loadCanvas(file: File, maxSide = MAX_SIDE): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { color, size, points } of strokes) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = size;
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, size / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
}

/** Ảnh nền + nét vẽ, cắt theo `rect` (toạ độ ảnh) nếu có; trả canvas mới */
export function compose(base: HTMLCanvasElement, strokes: Stroke[], rect?: Rect): HTMLCanvasElement {
  const r = rect ?? { x: 0, y: 0, w: base.width, h: base.height };
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(r.w));
  out.height = Math.max(1, Math.round(r.h));
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.translate(-r.x, -r.y);
  ctx.drawImage(base, 0, 0);
  drawStrokes(ctx, strokes);
  return out;
}

/** Xuất ảnh đã sửa thành tệp: giữ png/webp, còn lại jpeg; đổi đuôi tên cho khớp */
export async function canvasToFile(canvas: HTMLCanvasElement, original: File): Promise<File> {
  const type = original.type === 'image/png' || original.type === 'image/webp' ? original.type : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
  if (!blob) throw new Error('Không xuất được ảnh');
  const ext = type === 'image/jpeg' ? 'jpg' : type.slice(6);
  const name = original.name.replace(/\.[^.]+$/, '') || 'anh';
  return new File([blob], `${name}.${ext}`, { type });
}
