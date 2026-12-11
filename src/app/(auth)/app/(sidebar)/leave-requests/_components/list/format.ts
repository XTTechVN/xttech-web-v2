import { DurationType, LeaveRequestStatus, type LeaveRequest, type User } from '@/types';
import type { TagTone } from '@/components-remake';

export { DURATIONS, LEAVE_TYPES } from '@/config/leave-request';

export const STATUSES: Record<string, { label: string; tone: TagTone }> = {
  [LeaveRequestStatus.PENDING]: { label: 'Chờ duyệt', tone: 'amber' },
  [LeaveRequestStatus.APPROVED]: { label: 'Đã duyệt', tone: 'green' },
  [LeaveRequestStatus.REJECTED]: { label: 'Từ chối', tone: 'red' },
  [LeaveRequestStatus.CANCELLED]: { label: 'Đã hủy', tone: 'slate' },
};

export const statusOf = (s: string) => STATUSES[s] ?? { label: s, tone: 'slate' as TagTone };
export const labelOf = (list: { value: string; label: string }[], v: string) => list.find((o) => o.value === v)?.label ?? v;

// YYYY-MM-DD (hoặc ISO) → DD/MM/YYYY, không qua Date để khỏi lệch múi giờ
export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '–');

const p2 = (n: number) => String(n).padStart(2, '0');
/** Ngày giờ ISO (UTC) → DD/MM/YYYY HH:mm theo giờ máy; cắt chuỗi như fmtDate sẽ lùi ngày với giờ 00:00–07:00 ở Việt Nam */
export const fmtDateTime = (d?: string | null) => {
  if (!d) return '–';
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return d;
  return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
};
export const fmtRange = (r: Pick<LeaveRequest, 'startDate' | 'endDate'>) =>
  r.startDate === r.endDate ? fmtDate(r.startDate) : `${fmtDate(r.startDate)} → ${fmtDate(r.endDate)}`;

export const personName = (u?: Pick<User, 'fullName' | 'username'> | null) => u?.fullName || u?.username || 'Chưa cập nhật';

/** "2 ngày" hoặc tên ca khi nghỉ theo ca */
export const daysText = (r: LeaveRequest, shiftName: (id: string | null) => string) =>
  r.durationType === DurationType.CUSTOM_SHIFT ? shiftName(r.workShiftId) : r.totalDays != null ? `${r.totalDays} ngày` : '–';

export const isPending = (r: LeaveRequest) => r.status === LeaveRequestStatus.PENDING;
