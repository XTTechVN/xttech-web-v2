import type { PricingCycle, PricingPlan, OrgSubscription } from '@/types';

export type Cycle = PricingCycle;

export const CYCLES: { value: Cycle; label: string; months: number; off: string }[] = [
  { value: 'm', label: 'Theo tháng', months: 1, off: '' },
  { value: 'y1', label: '1 năm', months: 12, off: 'giảm 16,7 %' },
  { value: 'y2', label: '2 năm', months: 24, off: 'giảm 24 %' },
  { value: 'y3', label: '3 năm', months: 36, off: 'giảm 30 %' },
];

export const limitText = (v: number | null | undefined, unit?: string) =>
  v == null ? 'Không giới hạn' : `${v.toLocaleString('vi-VN')}${unit ? ` ${unit}` : ''}`;
export const priceText = (v: number | null) => (v === null ? 'Tặng kèm' : v === 0 ? 'Miễn phí' : `${v.toLocaleString('vi-VN')} đ`);

export const priceOf = (p: PricingPlan, c: Cycle) => p.prices.find((x) => x.cycle === c)?.price ?? 0;
export const taxOf = (p: PricingPlan, c: Cycle) => p.prices.find((x) => x.cycle === c)?.taxSurcharge ?? null;
export const hasTax = (p: PricingPlan) => p.prices.some((x) => x.taxSurcharge !== null);

// Hạn mức số của một phân hệ (hr = người dùng, project = dự án, doc = GB)
export const capOf = (p: PricingPlan, key: string): number | null => p.limits.find((l) => l.limitKey === key)?.limitValue ?? null;
export const limitLabel = (p: PricingPlan, key: string) => p.limits.find((l) => l.limitKey === key)?.label ?? '—';

export const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : 'Không hết hạn');
export const dateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

export const subTag = (s: OrgSubscription): { label: string; tone: 'green' | 'amber' | 'blue' } =>
  s.expiringSoon
    ? { label: 'Sắp hết hạn', tone: 'amber' }
    : s.status === 'trial'
      ? { label: 'Dùng thử', tone: 'blue' }
      : { label: 'Còn hạn', tone: 'green' };

// Phân hệ có hạn mức số khi tạo gói mới (các phân hệ còn lại đi theo nhân sự hoặc không giới hạn)
export const LIMIT_UNITS: Record<string, string> = {
  hr: 'người',
  project: 'dự án',
  task: 'việc',
  customer: 'KH/đối tác',
  doc: 'GB',
  chat: 'nhóm',
  accounting: 'chứng từ',
};

export const NEW_PLAN: PricingPlan = {
  id: 0,
  code: '',
  name: '',
  description: '',
  sortOrder: 99,
  firstMonthOffPct: 0,
  active: true,
  prices: CYCLES.map((c) => ({ cycle: c.value, price: 0, taxSurcharge: null })),
  limits: [],
  orgCount: 0,
};
