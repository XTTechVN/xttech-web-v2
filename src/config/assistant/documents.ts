// Trợ lý XT, module Tài liệu và văn bản ban hành: nhãn tương ứng gói `modules/documents` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { DOCUMENT_STATUS_MAP, DOCUMENT_TYPE_MAP } from '@/types/document';
import { fromStatusMap } from './to-enum-map';

export const documentCapabilities = {
  find_documents: { running: 'Đang tìm tài liệu', suggestions: ['Tài liệu nào chờ tôi duyệt?'] },
  get_rules: { running: 'Đang xem văn bản ban hành', suggestions: ['Văn bản nào tôi chưa đọc?'] },
  draft_review_document: { running: 'Đang soạn thẻ duyệt tài liệu', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const documentDrafts = {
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
  fileVersion: 'Phiên bản tệp',
  openDocument: 'Nội dung',
  effectiveDate: 'Hiệu lực từ',
  expirationDate: 'Hết hiệu lực',
};
