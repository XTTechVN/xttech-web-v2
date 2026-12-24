import type { ReceiptReason, ReceiptType } from '@/types';
import { STANDARD_UNIT_OPTIONS } from '../utils/unit-mapping';

export const RECEIPT_FORM_ID = 'receipt-form';

export const RECEIPT_TYPE_OPTIONS: { value: ReceiptType; label: string }[] = [
  { value: 'import', label: 'Nhập kho (vào kho)' },
  { value: 'export', label: 'Xuất kho (ra khỏi kho)' },
];

export const RECEIPT_REASONS: Record<ReceiptType, ReceiptReason[]> = {
  import: ['purchase', 'offcut_return', 'adjustment'],
  export: ['production_issue', 'rework_issue', 'adjustment', 'scrap', 'supplier_return'],
};

// Chỉ các lý do này mới có đối tác trên phiếu; lý do khác (kiểm kê, thanh lý...) không bày ô ra
export const SUPPLIER_REASONS: ReceiptReason[] = ['purchase', 'supplier_return'];
export const PROJECT_REASONS: ReceiptReason[] = ['production_issue', 'rework_issue'];

// Trong bảng, nút chọn chỉ hiện tên đơn vị; phần mô tả nằm ở dòng phụ trong menu
export const RECEIPT_UNIT_OPTIONS = STANDARD_UNIT_OPTIONS.map((o) => ({
  value: o.value,
  label: o.value,
  hint: o.label.match(/\((.*)\)/)?.[1],
}));

// Cột của bảng vật tư từ 1024px; cột không khai bề rộng nhận phần còn lại
export const RECEIPT_COLUMNS: { label: string; width?: string; className?: string }[] = [
  { label: 'Tìm & chọn vật tư', width: 'w-40' },
  { label: 'Mã VT *', width: 'w-40' },
  { label: 'Tên vật tư *' },
  { label: 'Màu sắc', width: 'w-36' },
  { label: 'ĐVT *', width: 'w-24' },
  { label: 'Tồn kho', width: 'w-24', className: 'text-right' },
  { label: 'Số lượng *', width: 'w-24', className: 'text-right' },
  { label: 'Đơn giá chưa VAT', width: 'w-32', className: 'text-right' },
  { label: 'Thành tiền', width: 'w-32', className: 'text-right' },
  { label: '', width: 'w-13' },
];

// Gợi ý màu nhôm khi nhập phiếu kho (vẫn cho gõ tự do)
export const RECEIPT_COLOR_SUGGESTIONS = [
  'Trắng sữa',
  'Trắng sứ',
  'Xám',
  'Xám ghi',
  'Xám đá ánh kim',
  'Nâu',
  'Nâu cafe',
  'Nâu mocha',
  'Đen',
  'Champagne',
  'Vân gỗ',
  'Anodized Vàng',
];
