import { DRAWING_MAX_MODEL_PAGES, DRAWING_MAX_PAGE_INDEX } from '@/config/assistant';

export interface DrawingPageRange {
  from: number;
  to: number;
}

/** Khoảng mặc định: cả tệp nếu không quá số trang gửi model, ngược lại là các trang đầu */
export const defaultDrawingRange = (numPages: number): DrawingPageRange => ({
  from: 1,
  to: Math.min(numPages, DRAWING_MAX_MODEL_PAGES, DRAWING_MAX_PAGE_INDEX),
});

/** Khoảng hợp lệ: số nguyên, nằm trong tệp và trong chỉ số trang tối đa, không quá số trang gửi model */
export function isValidDrawingRange({ from, to }: DrawingPageRange, numPages: number): boolean {
  return (
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    from >= 1 &&
    to >= from &&
    to <= Math.min(numPages, DRAWING_MAX_PAGE_INDEX) &&
    to - from + 1 <= DRAWING_MAX_MODEL_PAGES
  );
}
