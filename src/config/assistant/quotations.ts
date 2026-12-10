// Trợ lý XT, module Báo giá: nhãn tương ứng gói `modules/quotations` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { QUOTATION_STATUS_MAP } from '../quotation-contract';
import { fromStatusMap } from './to-enum-map';

export const quotationCapabilities = {
  get_pending_quotations: { running: 'Đang xem báo giá chờ duyệt', suggestions: ['Báo giá nào đang chờ duyệt?'] },
  get_project_quotations: { running: 'Đang xem báo giá của dự án', suggestions: ['Xem báo giá của một dự án'] },
  draft_create_quotation: { running: 'Đang soạn thẻ lập báo giá', suggestions: ['Lập báo giá cho một dự án'] },
  draft_submit_quotation: { running: 'Đang soạn thẻ trình duyệt', suggestions: [] },
  draft_approve_quotation: { running: 'Đang soạn thẻ duyệt báo giá', suggestions: [] },
  draft_return_quotation: { running: 'Đang soạn thẻ trả lại báo giá', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const quotationDrafts = {
  'quotation.create': { title: 'Lập báo giá', confirmLabel: 'Lập báo giá', done: 'Đã lập báo giá nháp.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
  'quotation.submit': { title: 'Trình duyệt báo giá', confirmLabel: 'Trình duyệt', done: 'Đã trình duyệt báo giá.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
  'quotation.approve': { title: 'Duyệt báo giá', confirmLabel: 'Duyệt báo giá', done: 'Đã duyệt báo giá.', linkLabel: 'Mở dự án', listPath: '/app/quotations' },
  'quotation.return': { title: 'Trả lại báo giá', confirmLabel: 'Trả lại báo giá', done: 'Đã trả lại báo giá.', linkLabel: 'Mở dự án', listPath: '/app/quotations', danger: true },
} satisfies AssistantDraftKindLabels;

export const quotationTables = {
  pending_quotations: 'Báo giá chờ duyệt',
  project_quotations: 'Báo giá của dự án',
};

export const quotationEnums = {
  quotationStatus: fromStatusMap(QUOTATION_STATUS_MAP),
};

export const quotationFields = {
  quotationCode: 'Báo giá',
  version: 'Phiên bản',
  quotationName: 'Tên báo giá',
  quotationNote: 'Ghi chú báo giá',
  project: 'Dự án',
  submitter: 'Người trình',
  submittedAt: 'Trình lúc',
  quotationStatus: 'Trạng thái',
  totalAmount: 'Tổng tiền',
  discountPercent: 'Chiết khấu',
  marginPercent: 'Biên lãi',
  returnReason: 'Lý do trả lại',
};
