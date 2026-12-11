import type { TagTone } from '@/components-remake';
import { SUGGESTION_TYPES as TYPES } from '@/config/suggestion';
import type { Suggestion } from '@/types';

export { TYPES };

export const typeOf = (t?: string | null) => TYPES.find((o) => o.value === (t || 'other').toLowerCase()) ?? TYPES[TYPES.length - 1];

export const STATUSES: Record<string, { label: string; tone: TagTone }> = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  approve: { label: 'Đã xử lý', tone: 'green' },
  reject: { label: 'Từ chối', tone: 'red' },
};

export const statusOf = (s: string) => STATUSES[s] ?? { label: 'Không rõ', tone: 'slate' as TagTone };

export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '–');

/** Người gửi: đề xuất ẩn danh luôn hiện "Ẩn danh" */
export const senderName = (s: Suggestion) => (s.anonymous ? 'Ẩn danh' : s.user?.fullName || s.user?.username || 'Chưa cập nhật');

export const isImage = (path: string) => /\.(jpe?g|png|webp|gif)$/i.test(path);
