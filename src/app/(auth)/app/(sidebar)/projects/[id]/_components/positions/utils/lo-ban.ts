/** Thước Lỗ Ban 52,2 cm (đo thông thủy): chu kỳ 522 mm, 8 cung bằng nhau theo đúng thứ tự dưới đây */
const RULER_LENGTH_MM = 522;

const RULER_SEGMENTS = [
  { name: 'Quý Nhân', isGood: true },
  { name: 'Hiểm Họa', isGood: false },
  { name: 'Thiên Tai', isGood: false },
  { name: 'Thiên Tài', isGood: true },
  { name: 'Nhân Lộc', isGood: true },
  { name: 'Cô Độc', isGood: false },
  { name: 'Thiên Tặc', isGood: false },
  { name: 'Tể Tướng', isGood: true },
] as const;

export function getLoBanSegment(sizeMm: number) {
  if (!Number.isFinite(sizeMm) || sizeMm <= 0) return null;
  // Đúng bội số của chu kỳ là điểm cuối cung 8, không phải đầu cung 1
  const remainder = sizeMm % RULER_LENGTH_MM || RULER_LENGTH_MM;
  const index = Math.ceil((remainder * RULER_SEGMENTS.length) / RULER_LENGTH_MM) - 1;
  return RULER_SEGMENTS[index];
}

/** Kích thước tròn mm thuộc cung tốt gần nhất về một phía (-1: nhỏ hơn, 1: lớn hơn) */
export function findNearestGoodSize(sizeMm: number, direction: -1 | 1) {
  let size = direction > 0 ? Math.floor(sizeMm) + 1 : Math.ceil(sizeMm) - 1;
  // Cung tốt lặp mỗi chu kỳ nên vòng lặp luôn dừng trong vòng một chu kỳ
  for (; size > 0; size += direction) {
    const segment = getLoBanSegment(size);
    if (segment?.isGood) return { size, name: segment.name };
  }
  return null;
}
