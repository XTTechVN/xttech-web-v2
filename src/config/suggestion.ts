// Loại đề xuất: dùng chung cho màn Đề xuất và thẻ của Trợ lý XT
import type { TagTone } from '@/components-remake';
import { SuggestionType } from '@/types';

export const SUGGESTION_TYPES: { value: string; label: string; tone: TagTone }[] = [
  { value: SuggestionType.PROCESS, label: 'Quy trình làm việc', tone: 'blue' },
  { value: SuggestionType.PRODUCT, label: 'Sản phẩm, dịch vụ', tone: 'green' },
  { value: SuggestionType.TECHNOLOGY, label: 'Kỹ thuật, CNTT', tone: 'amber' },
  { value: SuggestionType.COST, label: 'Tiết kiệm chi phí', tone: 'teal' },
  { value: SuggestionType.QUALITY, label: 'Chất lượng', tone: 'violet' },
  { value: SuggestionType.SAFETY, label: 'An toàn lao động', tone: 'red' },
  { value: SuggestionType.WORKPLACE, label: 'Môi trường làm việc', tone: 'orange' },
  { value: SuggestionType.WELFARE, label: 'Chế độ, phúc lợi', tone: 'pink' },
  { value: SuggestionType.TRAINING, label: 'Đào tạo, phát triển', tone: 'slate' },
  { value: SuggestionType.CUSTOMER, label: 'Chăm sóc khách hàng', tone: 'blue' },
  { value: SuggestionType.COMPLAINT, label: 'Phản ánh, khiếu nại', tone: 'red' },
  { value: SuggestionType.OTHER, label: 'Khác', tone: 'slate' },
];
