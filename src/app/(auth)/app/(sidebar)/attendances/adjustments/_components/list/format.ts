import type { TagTone } from '@/components-remake';
import type { AttendanceAdjustmentRequest, UserResponse } from '@/types';
import queryClient from '@/utils/query';

export const STATUSES: Record<string, { label: string; tone: TagTone }> = {
  pending: { label: 'Chờ duyệt', tone: 'amber' },
  approved: { label: 'Đã duyệt', tone: 'green' },
  rejected: { label: 'Từ chối', tone: 'red' },
};

export const statusOf = (s: string) => STATUSES[s] ?? { label: s, tone: 'slate' as TagTone };

export const TYPES = [
  { value: 'forgot_attendance', label: 'Quên chấm công' },
  { value: 'check_in', label: 'Bổ sung check-in' },
  { value: 'check_out', label: 'Bổ sung check-out' },
  { value: 'overtime', label: 'Tăng ca' },
  { value: 'late_arrival', label: 'Xin đi muộn' },
  { value: 'early_leave', label: 'Xin về sớm' },
];

// workDate dạng YYYY-MM-DD → DD/MM/YYYY (không qua Date để khỏi lệch múi giờ)
export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '–');

const p2 = (n: number) => String(n).padStart(2, '0');
/** Ngày giờ ISO (UTC) → DD/MM/YYYY HH:mm theo giờ máy; cắt chuỗi như fmtDate sẽ lùi ngày với giờ 00:00–07:00 ở Việt Nam */
export const fmtDateTime = (d?: string | null) => {
  if (!d) return '–';
  const t = new Date(d);
  if (Number.isNaN(t.getTime())) return d;
  return `${p2(t.getDate())}/${p2(t.getMonth() + 1)}/${t.getFullYear()} ${p2(t.getHours())}:${p2(t.getMinutes())}`;
};

export const hhmm = (v?: string | null) => (v ? (v.includes('T') ? v.substring(11, 16) : v.substring(0, 5)) : '');

export const personName = (u?: Pick<UserResponse, 'fullName'> | null) => u?.fullName || 'Chưa cập nhật';

// Loại khiếu nại quyết định đề nghị sửa giờ vào, giờ ra hay cả hai
export const touchesIn = (t: string) => t !== 'check_out' && t !== 'early_leave';
export const touchesOut = (t: string) => t !== 'check_in' && t !== 'late_arrival';

// Duyệt / từ chối / xóa đơn có thể đổi chấm công nên làm mới cả bảng công, báo cáo và trang chủ
export const invalidateAdjustmentData = () =>
  [
    'adjustments',
    'adjustments-stats',
    'adjustment-requests',
    'attendances',
    'attendances-stats',
    'attendance-report',
    'employee-attendance-detail',
    'payroll-daily-logs',
    'personal-recent-attendances',
    'my-today-attendance',
    'dashboard-summary',
  ].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));

/** "07:30 → 08:00" cho từng mốc có đề nghị; rỗng thì "–" */
export function changeText(r: AttendanceAdjustmentRequest) {
  if (r.requestType === 'late_arrival') return r.requestedCheckIn ? `Dự kiến đến ${hhmm(r.requestedCheckIn)}` : '–';
  if (r.requestType === 'early_leave') return r.requestedCheckOut ? `Dự kiến về ${hhmm(r.requestedCheckOut)}` : '–';
  const part = (label: string, from?: string | null, to?: string | null) =>
    to ? `${label} ${hhmm(from) ? `${hhmm(from)} → ` : ''}${hhmm(to)}` : null;
  return [part('Vào', r.oldCheckIn, r.requestedCheckIn), part('Ra', r.oldCheckOut, r.requestedCheckOut)].filter(Boolean).join(' · ') || '–';
}
