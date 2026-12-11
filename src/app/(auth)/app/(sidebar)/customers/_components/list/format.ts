import type { TagTone } from '@/components-remake';
import type { Customer } from '@/types';
import { googleMapsPinUrl } from '@/utils';

export const TYPES: { value: string; label: string; tone: TagTone }[] = [
  { value: 'potential', label: 'Tiềm năng', tone: 'blue' },
  { value: 'active', label: 'Đang hoạt động', tone: 'green' },
  { value: 'inactive', label: 'Ngưng hoạt động', tone: 'slate' },
  { value: 'vip', label: 'VIP', tone: 'amber' },
];

export const typeOf = (t?: string | null) =>
  TYPES.find((o) => o.value === t) ?? { value: '', label: t || 'Chưa phân loại', tone: 'slate' as TagTone };

export const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '–');

export const staffName = (c: Customer) => c.staff?.fullName || c.staff?.username || c.staff?.email || '–';

export const mapUrl = (c: Customer) => googleMapsPinUrl(c.latitude, c.longitude);
