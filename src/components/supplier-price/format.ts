const NUMBER = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** Tiền VNĐ nguyên: 1.234.000 đ; null = chưa có giá */
export const formatPrice = (value: number | null | undefined): string =>
  value === null || value === undefined ? '–' : `${NUMBER.format(value)} đ`;

export const formatNumber = (value: number): string => NUMBER.format(value);

const QUANTITY = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 });

/** Số lượng dòng giá, có thể thập phân (diện tích, mét dài) */
export const formatQuantity = (value: number): string => QUANTITY.format(value);

/** yyyy-mm-dd → dd/mm/yyyy; rỗng → '–' */
export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return '–';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
};

export const formatRange = (from: string | null, to: string | null): string => {
  if (!from && !to) return 'Không giới hạn';
  return `${from ? formatDate(from) : '…'} – ${to ? formatDate(to) : '…'}`;
};
