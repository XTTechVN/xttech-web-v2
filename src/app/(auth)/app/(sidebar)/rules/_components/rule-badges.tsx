import dayjs from 'dayjs';
import type { DocumentItem } from '@/types';

export const formatRuleDate = (value?: string | null): string => (value ? dayjs(value).format('DD/MM/YYYY') : '—');

export const formatRuleDateTime = (value?: string | null): string => (value ? dayjs(value).format('HH:mm DD/MM/YYYY') : '—');

// Số ngày còn lại của văn bản đang hiệu lực có ngày hết hạn; chưa ban hành hoặc không hết hạn thì null
export const getDaysUntilExpiry = (doc: DocumentItem): number | null => {
  if (doc.status !== 'published' || !doc.expirationDate) return null;
  return dayjs(doc.expirationDate).startOf('day').diff(dayjs().startOf('day'), 'day');
};
