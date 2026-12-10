// Trợ lý XT, module Nghỉ phép: nhãn tương ứng gói `modules/leave` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { DURATIONS, LEAVE_TYPES } from '../leave-request';
import { toEnumMap } from './to-enum-map';

export const leaveCapabilities = {
  get_my_leave_requests: { running: 'Đang xem đơn nghỉ của bạn', suggestions: ['Đơn nghỉ của tôi đang thế nào?'] },
  list_leave_requests_to_review: { running: 'Đang xem đơn chờ duyệt', suggestions: ['Đơn nghỉ đang chờ tôi duyệt'] },
  draft_leave_request: { running: 'Đang soạn đơn nghỉ phép', suggestions: ['Xin nghỉ phép ngày mai'] },
  draft_review_leave_request: { running: 'Đang chuẩn bị thẻ duyệt đơn', suggestions: [] },
  draft_delete_leave_request: { running: 'Đang chuẩn bị thẻ xóa đơn', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const leaveDrafts = {
  'leave_request.create': { title: 'Đơn xin nghỉ phép', confirmLabel: 'Gửi đơn', done: 'Đã gửi đơn nghỉ phép.', linkLabel: 'Mở trang Nghỉ phép', listPath: '/app/leave-requests' },
  'leave_request.review': { title: 'Duyệt đơn nghỉ phép', confirmLabel: 'Xác nhận duyệt', done: 'Đã xử lý đơn nghỉ phép.', linkLabel: 'Mở trang Nghỉ phép', listPath: '/app/leave-requests' },
  'leave_request.delete': { title: 'Xóa đơn nghỉ phép', confirmLabel: 'Xác nhận xóa', done: 'Đã xóa đơn nghỉ phép.', linkLabel: 'Mở trang Nghỉ phép', listPath: '/app/leave-requests', danger: true },
} satisfies AssistantDraftKindLabels;

export const leaveEnums = { leaveType: toEnumMap(LEAVE_TYPES), durationType: toEnumMap(DURATIONS) };

export const leaveFields = {
  leaveType: 'Loại nghỉ',
  durationType: 'Thời lượng',
  totalDays: 'Số ngày',
};
