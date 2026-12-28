// Lý do thiếu công: dùng cho form "Không chấm được", form giải trình và trang Khiếu nại
import type { AttendanceReasonCode } from '@/types';

export const ATTENDANCE_REASON_LABELS: Record<AttendanceReasonCode, string> = {
  forgot: 'Quên chấm công',
  late_overtime: 'Tăng ca muộn',
  network: 'Mất mạng',
  app_error: 'Lỗi ứng dụng',
  battery: 'Hết pin',
  camera: 'Lỗi camera',
  gps: 'Lỗi định vị',
  other: 'Lý do khác',
};

export const PUNCH_FAILURE_REASONS: AttendanceReasonCode[] = ['camera', 'gps', 'network', 'app_error', 'other'];
export const EXPLANATION_REASONS: AttendanceReasonCode[] = ['forgot', 'late_overtime', 'network', 'app_error', 'battery', 'other'];

/** Chấm vào trễ từ chừng này phút thì hỏi "vừa đến hay quên chấm" */
export const LATE_QUESTION_MINUTES = 60;
