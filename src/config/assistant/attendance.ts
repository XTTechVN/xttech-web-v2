// APEX, module Chấm công và đơn công: nhãn tương ứng gói `modules/attendance` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { REQUEST_TYPE_LABELS } from '@/types/attendance';

export const attendanceCapabilities = {
  get_my_attendance: { running: 'Đang xem chấm công của bạn', suggestions: ['Hôm nay tôi đã chấm công chưa?'] },
  get_team_attendance: { running: 'Đang xem chấm công cả nhóm', suggestions: ['Hôm nay ai nghỉ, ai đi muộn?'] },
  get_department_roster: { running: 'Đang xem lịch phòng ban', suggestions: ['Hôm nay ai chưa chấm công?'] },
  get_attendance_summary: { running: 'Đang xem bảng công tháng', suggestions: ['Tháng này ai đi muộn nhiều nhất?'] },
  get_work_shifts: { running: 'Đang xem ca làm việc', suggestions: ['Ca làm việc mấy giờ?'] },
  get_attendance_requests: { running: 'Đang xem đơn khiếu nại công', suggestions: [] },
  list_attendance_requests_to_review: { running: 'Đang xem đơn công chờ duyệt', suggestions: ['Đơn khiếu nại đang chờ tôi duyệt'] },
  draft_attendance_request: { running: 'Đang soạn đơn chấm công', suggestions: ['Xin đi muộn sáng mai', 'Quên chấm công hôm qua'] },
  draft_review_attendance_request: { running: 'Đang chuẩn bị thẻ duyệt đơn', suggestions: [] },
  draft_delete_attendance_request: { running: 'Đang chuẩn bị thẻ xóa đơn', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const attendanceDrafts = {
  'attendance_request.create': { title: 'Khiếu nại chấm công', confirmLabel: 'Gửi khiếu nại', done: 'Đã gửi đơn, chờ duyệt.', linkLabel: 'Mở trang Khiếu nại', listPath: '/app/attendances/adjustments' },
  'attendance_request.review': { title: 'Duyệt đơn khiếu nại công', confirmLabel: 'Xác nhận duyệt', done: 'Đã xử lý đơn khiếu nại.', linkLabel: 'Mở trang Khiếu nại', listPath: '/app/attendances/adjustments' },
  'attendance_request.delete': { title: 'Xóa đơn khiếu nại công', confirmLabel: 'Xác nhận xóa', done: 'Đã xóa đơn khiếu nại.', linkLabel: 'Mở trang Khiếu nại', listPath: '/app/attendances/adjustments', danger: true },
} satisfies AssistantDraftKindLabels;

export const attendanceEnums = { attendanceRequestType: REQUEST_TYPE_LABELS };

export const attendanceFields = {
  requestType: 'Loại đơn',
  workDate: 'Ngày công',
  requestedCheckIn: 'Giờ vào',
  requestedCheckOut: 'Giờ ra',
  currentAttendance: 'Chấm công đang có',
};

/** Đơn đi muộn / về sớm: giờ xin là giờ dự kiến, không phải giờ chấm công */
export const ASSISTANT_FIELD_LABEL_BY_REQUEST_TYPE: Record<string, Record<string, string>> = {
  late_arrival: { requestedCheckIn: 'Giờ dự kiến đến' },
  early_leave: { requestedCheckOut: 'Giờ dự kiến về' },
  overtime: { requestedCheckIn: 'Từ giờ', requestedCheckOut: 'Đến giờ' },
};
