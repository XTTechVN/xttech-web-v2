export type AttendanceReasonCode = 'forgot' | 'late_overtime' | 'network' | 'app_error' | 'battery' | 'camera' | 'gps' | 'other';

export interface AttendanceGateShift {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
}

/** Hôm nay người đang đăng nhập có phải chấm công ngay không (theo giờ máy chủ) */
export interface AttendanceGateState {
  /** choose: ca trước quên chấm ra mà đã tới ca sau */
  action: 'none' | 'check_in' | 'choose';
  blocking: boolean;
  shift: AttendanceGateShift | null;
  openSession: { attendanceId: number; shiftName: string; checkIn: string } | null;
  missingCount: number;
  /** Lần tới trạng thái có thể đổi; null: phòng ban không bắt buộc chấm công */
  nextCheckAt: string | null;
}

export interface PunchFailurePayload {
  workShiftId: number;
  reasonCode: AttendanceReasonCode;
  occurredAt: string;
}

/** Ca thiếu công cần giải trình, kèm giờ gợi ý */
export interface MissingShift {
  attendanceId: number;
  workDate: string;
  workShiftId: number;
  shiftName: string;
  kind: 'missing_checkout' | 'absent';
  checkIn: string | null;
  suggestedCheckIn: string | null;
  suggestedCheckOut: string;
  suggestedReasonCode: AttendanceReasonCode | null;
  overtime: { requestId: number; startTime: string | null; endTime: string | null; status: string } | null;
}

export interface ShiftExplanation {
  attendanceId: number;
  checkIn: string | null;
  checkOut: string;
  reasonCode: AttendanceReasonCode;
  note: string | null;
  overtime: { startTime: string; endTime: string; reason: string } | null;
}

export interface BulkReviewPayload {
  ids: number[];
  status: 'approved' | 'rejected';
  reviewNote: string | null;
}

export interface BulkReviewResult {
  id: number;
  ok: boolean;
  message: string | null;
}
