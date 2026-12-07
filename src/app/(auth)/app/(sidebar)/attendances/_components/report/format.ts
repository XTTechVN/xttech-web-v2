import type { TagTone } from '@/components-remake';
import type { AttendanceReportItem } from '@/types';

export const POLICY: Record<string, { label: string; tone: TagTone }> = {
  administrative: { label: 'Hành chính', tone: 'teal' },
  seasonal: { label: 'Thời vụ', tone: 'blue' },
  part_time: { label: 'Part-time', tone: 'amber' },
};

export const policyOf = (r: AttendanceReportItem) =>
  POLICY[r.attendancePolicy ?? 'administrative'] ?? { label: r.attendancePolicy ?? 'Hành chính', tone: 'slate' as TagTone };

export const reportName = (r: AttendanceReportItem) => r.fullName || r.username || 'Chưa cập nhật';

/** Part-time tính theo giờ nên không có ngày công */
export const workDaysText = (r: AttendanceReportItem) => (r.attendancePolicy === 'part_time' ? 'Theo giờ' : `${r.workDays ?? 0} công`);
