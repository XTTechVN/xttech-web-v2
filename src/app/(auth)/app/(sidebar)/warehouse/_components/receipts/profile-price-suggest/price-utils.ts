export const MIN_PRICE_PER_KG = 1;
export const MAX_PRICE_PER_KG = 10_000_000;

/** Làm tròn giá gợi ý đến 1.000 đ, không thấp hơn 1.000 */
export const roundToThousand = (n: number) => Math.max(1000, Math.round(n / 1000) * 1000);

/** Chỉ giữ chữ số; chuỗi rỗng nếu không có */
export const digitsOnly = (v: string) => v.replace(/\D/g, '');

/** Giá hợp lệ: số nguyên 1..10.000.000, nếu không trả null */
export function parsePricePerKg(v: string): number | null {
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= MIN_PRICE_PER_KG && n <= MAX_PRICE_PER_KG ? n : null;
}

/** % chênh so với giá cũ; null khi giá cũ bằng 0 */
export const diffPercent = (oldPrice: number, newPrice: number) =>
  oldPrice > 0 ? ((newPrice - oldPrice) / oldPrice) * 100 : null;
