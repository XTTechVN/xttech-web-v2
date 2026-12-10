// Nhãn loại nghỉ và thời lượng: dùng chung cho trang Nghỉ phép và Trợ lý XT
import { DurationType, LeaveType } from '@/types';

export const LEAVE_TYPES = [
  { value: LeaveType.ANNUAL, label: 'Nghỉ phép năm' },
  { value: LeaveType.UNPAID, label: 'Nghỉ không lương' },
  { value: LeaveType.SICK, label: 'Nghỉ ốm đau' },
  { value: LeaveType.MATERNITY, label: 'Nghỉ thai sản' },
  { value: LeaveType.WEDDING, label: 'Nghỉ kết hôn' },
  { value: LeaveType.BEREAVEMENT, label: 'Nghỉ tang chế' },
  { value: LeaveType.OTHER, label: 'Nghỉ khác' },
];

export const DURATIONS = [
  { value: DurationType.FULL_DAY, label: 'Cả ngày' },
  { value: DurationType.MORNING, label: 'Nửa ngày sáng' },
  { value: DurationType.AFTERNOON, label: 'Nửa ngày chiều' },
  { value: DurationType.CUSTOM_SHIFT, label: 'Theo ca cụ thể' },
];
