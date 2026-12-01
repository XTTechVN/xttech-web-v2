/** Tỷ lệ 0..100 backend tính sẵn; null = không có việc để tính */
export const formatRate = (rate: number | null) =>
  rate === null ? '—' : `${rate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;

/** Thời điểm backend tính số liệu, hiện theo giờ máy */
export const formatGeneratedAt = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

/** Backend chỉ nhận tháng từ 2000 đến 2099 */
export const isReportMonth = (month: string) => /^20\d{2}-(0[1-9]|1[0-2])$/.test(month);
