import type {
  FinanceVoucherGroup,
  ImportOutcome,
  ImportResolution,
  TaxInvoiceDirection,
  TaxInvoiceStatus,
  VoucherType,
} from '@/types';

/** Trạng thái hiển thị của một dòng (hoặc một phiếu) trong bảng nhập */
/** `new`: phiếu thêm tay, người dùng chưa chạm vào nên chưa hiện lỗi */
export type ImportRowState = 'new' | 'ok' | 'warning' | 'error' | 'duplicate';

export const FINANCE_IMPORT_ROW_STATE_MAP: Record<ImportRowState, { label: string; tone: 'slate' | 'green' | 'amber' | 'red' | 'blue' }> = {
  new: { label: 'Mới', tone: 'slate' },
  ok: { label: 'Hợp lệ', tone: 'green' },
  warning: { label: 'Có cảnh báo', tone: 'amber' },
  error: { label: 'Lỗi', tone: 'red' },
  duplicate: { label: 'Trùng, chưa chọn', tone: 'blue' },
};

/** Cách xử lý dòng trùng (create không hiện vì dòng không trùng mặc định tạo mới) */
export const FINANCE_IMPORT_RESOLUTION_MAP: Record<Exclude<ImportResolution, null>, string> = {
  create: 'Tạo mới',
  overwrite: 'Ghi đè bản ghi cũ',
  update_status: 'Chỉ cập nhật trạng thái',
};

export const FINANCE_IMPORT_OUTCOME_MAP: Record<ImportOutcome, { label: string; tone: 'green' | 'blue' | 'teal' | 'red' }> = {
  created: { label: 'Đã tạo mới', tone: 'green' },
  overwritten: { label: 'Đã ghi đè', tone: 'blue' },
  status_updated: { label: 'Đã cập nhật trạng thái', tone: 'teal' },
  failed: { label: 'Thất bại', tone: 'red' },
};

/** Mã lỗi xóa hàng loạt và mã lỗi chặn ghi đè -> nhãn ngắn tiếng Việt */
export const FINANCE_BULK_DELETE_CODE_MAP: Record<string, string> = {
  VOUCHER_NOT_FOUND: 'Không tìm thấy phiếu',
  TAX_INVOICE_NOT_FOUND: 'Không tìm thấy hóa đơn',
  VOUCHER_ALREADY_POSTED: 'Phiếu đã ghi sổ',
  PERIOD_LOCKED: 'Kỳ đã khóa sổ',
  PERIOD_TAX_FILED_LOCKED: 'Kỳ đã nộp tờ khai thuế',
  INVOICE_LINKED_TO_POSTED_VOUCHER: 'Hóa đơn gắn phiếu đã ghi sổ',
  FIXED_ASSET_VOUCHER_SYSTEM_GENERATED: 'Phiếu hệ thống sinh từ tài sản cố định',
  OVERWRITE_BLOCKED: 'Không được ghi đè',
  DUPLICATE_TAX_INVOICE: 'Hóa đơn đã tồn tại',
  DUPLICATE_VOUCHER_NO: 'Số phiếu đã tồn tại',
  NOT_FOUND: 'Không tìm thấy bản ghi',
};

export function getFinanceCodeLabel(code: string | null | undefined): string {
  if (!code) return '';
  return FINANCE_BULK_DELETE_CODE_MAP[code] ?? code;
}

export const TAX_INVOICE_IMPORT_STATUS_OPTIONS: Array<{ value: TaxInvoiceStatus; label: string }> = [
  { value: 'active', label: 'Hiệu lực' },
  { value: 'adjusted', label: 'Điều chỉnh' },
  { value: 'replaced', label: 'Bị thay thế' },
  { value: 'cancelled', label: 'Đã hủy' },
];

export const TAX_INVOICE_IMPORT_DIRECTION_OPTIONS: Array<{ value: TaxInvoiceDirection; label: string }> = [
  { value: 'input', label: 'Đầu vào' },
  { value: 'output', label: 'Đầu ra' },
];

/** Mọi loại phiếu nhập được ở mọi tab; hệ thống phân loại theo cột Loại phiếu của file */
export const VOUCHER_IMPORT_TYPES: VoucherType[] = ['cash_receipt', 'cash_payment', 'bank_receipt', 'bank_payment', 'general_journal'];

export const VOUCHER_GROUP_MAP: Record<
  FinanceVoucherGroup,
  { label: string; fileLabel: string; defaultType: VoucherType; exportTypes: VoucherType[] }
> = {
  all: {
    label: 'Tất cả loại phiếu',
    fileLabel: 'phiếu',
    defaultType: 'cash_receipt',
    exportTypes: [...VOUCHER_IMPORT_TYPES, 'closing_entry'],
  },
  cash: {
    label: 'Phiếu thu, chi tiền mặt',
    fileLabel: 'phiếu tiền mặt',
    defaultType: 'cash_receipt',
    exportTypes: ['cash_receipt', 'cash_payment'],
  },
  bank: {
    label: 'Phiếu thu, chi ngân hàng',
    fileLabel: 'phiếu ngân hàng',
    defaultType: 'bank_receipt',
    exportTypes: ['bank_receipt', 'bank_payment'],
  },
  journal: {
    label: 'Chứng từ tổng hợp',
    fileLabel: 'chứng từ tổng hợp',
    defaultType: 'general_journal',
    exportTypes: ['general_journal', 'closing_entry'],
  },
};

/** Các thao tác Excel, giới hạn khớp hợp đồng API */
export const FINANCE_IMPORT_LIMITS = {
  maxFileBytes: 5 * 1024 * 1024,
  maxRows: 2000,
  bulkDeleteMax: 200,
  pageSize: 50,
  validateDelayMs: 600,
} as const;
