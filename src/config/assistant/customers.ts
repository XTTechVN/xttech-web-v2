// Trợ lý XT, module Khách hàng: nhãn tương ứng gói `modules/customers` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { CUSTOMER_LOG_CHANNEL_OPTIONS, CUSTOMER_LOG_STATUS_OPTIONS, CUSTOMER_LOG_TYPE_OPTIONS, CUSTOMER_TYPE_OPTIONS } from '../customer';
import { toEnumMap } from './to-enum-map';

export const customerCapabilities = {
  find_customers: { running: 'Đang tìm khách hàng', suggestions: ['Khách tiềm năng của tôi'] },
  get_customer_care: { running: 'Đang xem lịch sử chăm sóc', suggestions: [] },
  get_customer_detail: { running: 'Đang xem hồ sơ khách hàng', suggestions: [] },
  find_customer_providers: { running: 'Đang xem đối tác giới thiệu', suggestions: [] },
  draft_customer_log: { running: 'Đang soạn nhật ký chăm sóc', suggestions: ['Ghi lại cuộc gọi chăm sóc khách'] },
  draft_update_customer: { running: 'Đang soạn thẻ sửa khách hàng', suggestions: [] },
  draft_customer: { running: 'Đang soạn thẻ khách mới', suggestions: ['Tạo khách hàng mới'] },
} satisfies AssistantCapabilityLabels;

export const customerDrafts = {
  'customer.create': { title: 'Tạo khách hàng', confirmLabel: 'Tạo khách hàng', done: 'Đã tạo khách hàng.', linkLabel: 'Mở trang Khách hàng', listPath: '/app/customers' },
  'customer.update': { title: 'Sửa thông tin khách hàng', confirmLabel: 'Lưu thay đổi', done: 'Đã cập nhật khách hàng.', linkLabel: 'Mở trang Khách hàng', listPath: '/app/customers' },
  'customer_log.create': { title: 'Ghi nhật ký chăm sóc', confirmLabel: 'Lưu tương tác', done: 'Đã ghi nhật ký chăm sóc.', linkLabel: 'Mở trang Khách hàng', listPath: '/app/customers' },
} satisfies AssistantDraftKindLabels;

export const customerTables = {
  customer_profile: 'Hồ sơ khách hàng',
  customer_care_log: 'Lịch sử chăm sóc',
};

export const customerEnums = {
  customerType: toEnumMap(CUSTOMER_TYPE_OPTIONS),
  customerKind: { individual: 'Cá nhân', company: 'Doanh nghiệp' },
  careChannel: toEnumMap(CUSTOMER_LOG_CHANNEL_OPTIONS),
  careAssessment: toEnumMap(CUSTOMER_LOG_TYPE_OPTIONS),
  careResult: toEnumMap(CUSTOMER_LOG_STATUS_OPTIONS),
};

export const customerFields = {
  customer: 'Khách hàng',
  phone: 'Số điện thoại',
  customerType: 'Phân loại',
  customerKind: 'Loại khách',
  companyName: 'Tên doanh nghiệp',
  provider: 'Đối tác giới thiệu',
  receivedDate: 'Ngày nhận thông tin',
  staff: 'Người phụ trách',
  channel: 'Kênh liên hệ',
  assessment: 'Đánh giá',
  result: 'Kết quả',
  careNote: 'Nội dung trao đổi',
  nextFollowDate: 'Hẹn chăm sóc tiếp',
  loggedOn: 'Ngày chăm sóc',
  taxCode: 'Mã số thuế',
  representativeName: 'Người đại diện',
  representativeRole: 'Chức vụ người đại diện',
};
