// APEX, module Đề xuất: nhãn tương ứng gói `modules/suggestions` của backend
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { SUGGESTION_TYPES } from '../suggestion';
import { toEnumMap } from './to-enum-map';

export const suggestionCapabilities = {
  get_suggestions: { running: 'Đang xem đề xuất', suggestions: ['Đề xuất của tôi đến đâu rồi?'] },
  draft_suggestion: { running: 'Đang soạn đề xuất', suggestions: ['Gửi một đề xuất góp ý'] },
  draft_review_suggestion: { running: 'Đang chuẩn bị thẻ duyệt đề xuất', suggestions: [] },
  draft_delete_suggestion: { running: 'Đang chuẩn bị thẻ xóa đề xuất', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const suggestionDrafts = {
  'suggestion.create': { title: 'Gửi đề xuất', confirmLabel: 'Gửi đề xuất', done: 'Đã gửi đề xuất.', linkLabel: 'Mở trang Đề xuất', listPath: '/app/suggestions' },
  'suggestion.review': { title: 'Duyệt đề xuất', confirmLabel: 'Xác nhận duyệt', done: 'Đã xử lý đề xuất.', linkLabel: 'Mở trang Đề xuất', listPath: '/app/suggestions' },
  'suggestion.delete': { title: 'Xóa đề xuất', confirmLabel: 'Xác nhận xóa', done: 'Đã xóa đề xuất.', linkLabel: 'Mở trang Đề xuất', listPath: '/app/suggestions', danger: true },
} satisfies AssistantDraftKindLabels;

export const suggestionEnums = { suggestionType: toEnumMap(SUGGESTION_TYPES) };

export const suggestionFields = {
  suggestionType: 'Loại đề xuất',
  content: 'Nội dung',
  sentOn: 'Ngày gửi',
  attachmentCount: 'Số tệp đính kèm',
  attachmentNames: 'Tệp đính kèm',
};
