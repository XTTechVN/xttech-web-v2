import type { TagTone } from '@/components-remake';
import type {
  BankStatementBlockedReason,
  BankStatementLineStatus,
  BankStatementMapping,
  BankStatementMappingSource,
} from '@/types';

export const BANK_LINE_STATUS_MAP: Record<BankStatementLineStatus, { label: string; tone: TagTone }> = {
  unmatched: { label: 'Chưa ghép', tone: 'amber' },
  pending: { label: 'Chờ ghi sổ', tone: 'blue' },
  matched: { label: 'Đã khớp', tone: 'green' },
  ignored: { label: 'Bỏ qua', tone: 'slate' },
};

export const BANK_LINE_STATUS_OPTIONS = (Object.keys(BANK_LINE_STATUS_MAP) as BankStatementLineStatus[]).map(
  (value) => ({ value, label: BANK_LINE_STATUS_MAP[value].label }),
);

export const BANK_BLOCKED_REASON_MAP: Record<BankStatementBlockedReason, string> = {
  missing_bank_account: 'Dòng 112 trên chứng từ chưa chọn tài khoản ngân hàng. Sửa chứng từ rồi ghép.',
};

export const BANK_MAPPING_SOURCE_MAP: Record<BankStatementMappingSource, string> = {
  saved: 'Đang dùng cách chọn cột của lần nhập trước.',
  guessed: 'Cột được đoán tự động. Hãy kiểm tra trước khi nhập.',
  request: 'Đang dùng cột bạn vừa chọn.',
};

export type BankColumnField = 'date' | 'description' | 'amount' | 'debit' | 'credit' | 'balance' | 'reference';

export const BANK_COLUMN_LABELS: Record<BankColumnField, string> = {
  date: 'Cột Ngày (bắt buộc)',
  description: 'Cột Nội dung (bắt buộc)',
  amount: 'Cột Số tiền',
  debit: 'Cột Ghi nợ (tiền ra)',
  credit: 'Cột Ghi có (tiền vào)',
  balance: 'Cột Số dư (nếu có)',
  reference: 'Cột Mã giao dịch (nếu có)',
};

export const EMPTY_BANK_MAPPING: BankStatementMapping = {
  headerRow: 1,
  date: null,
  description: null,
  amount: null,
  debit: null,
  credit: null,
  balance: null,
  reference: null,
  invertSign: false,
};

/** Một dòng sao kê ghép tối đa số chứng từ này */
export const BANK_MATCH_MAX_VOUCHERS = 20;
export const BANK_CANDIDATE_DEFAULT_DAYS = 7;
export const BANK_CANDIDATE_MAX_DAYS = 60;
