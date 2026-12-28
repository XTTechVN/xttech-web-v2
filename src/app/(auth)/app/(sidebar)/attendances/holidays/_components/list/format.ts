import type { Holiday } from '@/types';

// YYYY-MM-DD → DD/MM/YYYY, không qua Date để khỏi lệch múi giờ
const fmtDate = (d: string) => d.split('-').reverse().join('/');

export const fmtRange = (h: Pick<Holiday, 'startDate' | 'endDate'>) =>
  h.startDate === h.endDate ? fmtDate(h.startDate) : `${fmtDate(h.startDate)} → ${fmtDate(h.endDate)}`;

export const dayCount = (h: Pick<Holiday, 'startDate' | 'endDate'>) =>
  Math.round((Date.parse(h.endDate) - Date.parse(h.startDate)) / 86_400_000) + 1;

export const scopeText = (h: Holiday) =>
  h.appliesToAll ? 'Tất cả phòng ban' : h.departments.map((d) => d.name).join(', ') || 'Chưa có phòng ban';
