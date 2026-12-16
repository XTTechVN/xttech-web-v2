// APEX, module Tài liệu và văn bản ban hành: nhãn tương ứng gói `modules/documents` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { DOCUMENT_STATUS_MAP, DOCUMENT_TYPE_MAP } from '@/types/document';
import { fromStatusMap } from './to-enum-map';

export const documentCapabilities = {
  find_documents: { running: 'Đang tìm tài liệu', suggestions: ['Tài liệu nào chờ tôi duyệt?'] },
  get_rules: { running: 'Đang xem văn bản ban hành', suggestions: ['Văn bản nào tôi chưa đọc?'] },
  draft_review_document: { running: 'Đang soạn thẻ duyệt tài liệu', suggestions: [] },
  draft_upload_document: { running: 'Đang soạn thẻ lưu tài liệu', suggestions: [] },
  draft_add_document_version: { running: 'Đang soạn thẻ thêm phiên bản tệp', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const documentDrafts = {
  'document.upload': { title: 'Lưu thành tài liệu', confirmLabel: 'Lưu tài liệu', done: 'Đã lưu tệp thành tài liệu mới.', linkLabel: 'Mở danh sách tài liệu', listPath: '/app/documents' },
  'document.version': { title: 'Thêm phiên bản tệp', confirmLabel: 'Thêm phiên bản', done: 'Đã thêm phiên bản mới cho tài liệu.', linkLabel: 'Mở tài liệu', listPath: '/app/documents' },
  'document.review': { title: 'Duyệt tài liệu', confirmLabel: 'Xác nhận duyệt', done: 'Đã ghi quyết định cho tài liệu.', linkLabel: 'Mở tài liệu', listPath: '/app/documents' },
} satisfies AssistantDraftKindLabels;

export const documentTables = {
  documents: 'Tài liệu',
  document_rules: 'Văn bản ban hành',
};

export const documentEnums = {
  documentType: { ...fromStatusMap(DOCUMENT_TYPE_MAP), incident_report: 'Báo cáo sự cố', proposal: 'Đề xuất' },
  documentStatus: fromStatusMap(DOCUMENT_STATUS_MAP),
};

export const documentFields = {
  documentCode: 'Mã',
  documentTitle: 'Tên tài liệu',
  documentType: 'Loại',
  documentStatus: 'Trạng thái',
  author: 'Người soạn',
  approver: 'Người được chỉ định duyệt',
  fileName: 'Tệp đính kèm',
  fileSource: 'Nguồn tệp',
  fileVersion: 'Phiên bản tệp',
  fileSize: 'Dung lượng',
  previousFile: 'Tệp hiện hành',
  changeSummary: 'Tóm tắt thay đổi',
  openDocument: 'Nội dung',
  effectiveDate: 'Hiệu lực từ',
  expirationDate: 'Hết hiệu lực',
};
