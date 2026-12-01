const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD theo giờ máy (toISOString là UTC nên 00:00–07:00 ở Việt Nam bị lùi ngày/tháng) */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Tháng hiện tại (YYYY-MM) theo giờ máy */
export const currentMonth = () => localDay().slice(0, 7);

/** Tiến / lùi một số tháng từ chuỗi YYYY-MM */
export const shiftMonth = (month: string, delta: number) => {
  const [y, m] = month.split('-').map(Number);
  return localDay(new Date(y, m - 1 + delta, 1)).slice(0, 7);
};
