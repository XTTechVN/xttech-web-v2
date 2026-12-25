import type {
  ReconciliationCause,
  ReconciliationCauseGroup,
  ReconciliationDocument,
  ReconciliationRowKind,
} from '@/types';

/** Đường dẫn tới tab "Đối soát kho" của đúng tháng */
export const reconciliationHref = (year: number, month: number) =>
  `/app/finance/closing?view=inventory_reconciliation&month=${year}-${String(month).padStart(2, '0')}`;

export const RECONCILIATION_GROUP_MAP: Record<ReconciliationCauseGroup, { label: string; tone: 'amber' | 'slate' }> = {
  action_required: { label: 'Cần xử lý', tone: 'amber' },
  temporary: { label: 'Tạm thời', tone: 'slate' },
};

export const RECONCILIATION_GROUP_ORDER: ReconciliationCauseGroup[] = ['action_required', 'temporary'];

/** `todo` là việc cần làm ở phần tóm tắt; câu theo từng chứng từ lấy từ `reconciliationHint` */
export const RECONCILIATION_CAUSE_MAP: Record<ReconciliationCause, { label: string; todo: string }> = {
  receipt_not_posted: { label: 'Phiếu chưa hạch toán', todo: 'Vào Hàng chờ để hạch toán, hoặc ghi sổ chứng từ còn nháp.' },
  period_mismatch: { label: 'Ghi sổ khác tháng', todo: 'Ngày ghi sổ khác tháng duyệt phiếu, tự hết ở tháng ghi sổ.' },
  zero_price_receipt: { label: 'Phiếu nhập chưa có giá', todo: 'Đối chiếu khi có hóa đơn. Hàng nhà cung cấp tặng thì hỏi kế toán trưởng.' },
  posted_other_account: { label: 'Ghi vào tài khoản khác', todo: 'Kiểm lại chứng từ của phiếu đã ghi vào tài khoản khác tài khoản kho.' },
  amount_mismatch: { label: 'Tiền chứng từ khác phiếu', todo: 'Kiểm lại tiền trên chứng từ. Đề-xê không tính giá trị.' },
  card_value_difference: { label: 'Giá trị kho khác tiền phiếu', todo: 'Ghi bút toán giữa 152 và 632 cho phần lệch, chọn đúng vật tư.' },
  manual_voucher: { label: 'Chứng từ nhập tay', todo: 'Kiểm lại các chứng từ nhập tay vào tài khoản kho.' },
  opening_balance: { label: 'Tồn đầu khác số dư đầu', todo: 'Rà lại tồn đầu khai ở kho và số dư đầu trên sổ.' },
};

/** Thứ tự làm việc: nguyên nhân hay làm mất hiệu lực các nguyên nhân sau đứng trước */
export const RECONCILIATION_CAUSE_ORDER = Object.keys(RECONCILIATION_CAUSE_MAP) as ReconciliationCause[];

export const RECONCILIATION_CAUSE_OPTIONS = RECONCILIATION_CAUSE_ORDER.map((value) => ({
  value,
  label: RECONCILIATION_CAUSE_MAP[value].label,
}));

export const RECONCILIATION_ROW_KIND_LABEL: Record<Exclude<ReconciliationRowKind, 'item'>, string> = {
  unlinked: 'Số trên sổ không gắn vật tư',
  opening: 'Chênh lệch tồn đầu',
};

/** Câu hướng dẫn cho một chứng từ trong chi tiết đối soát */
export function reconciliationHint(doc: ReconciliationDocument): string {
  const no = doc.voucherNo ?? '';
  switch (doc.cause) {
    case 'receipt_not_posted':
      return doc.voucherStatus === 'draft' && no ? `Ghi sổ chứng từ nháp ${no}.` : 'Vào Hàng chờ để hạch toán.';
    case 'posted_other_account':
      return `Phiếu đã ghi vào tài khoản khác tài khoản kho, kiểm lại chứng từ ${no}.`;
    case 'card_value_difference': {
      const entry = doc.difference < 0 ? 'Ghi Nợ 152/Có 632 phần lệch, chọn đúng vật tư.' : 'Ghi Nợ 632/Có 152 phần lệch, chọn đúng vật tư.';
      return doc.receiptReason === 'supplier_return' ? `Phiếu trả hàng khác giá bình quân. ${entry}` : entry;
    }
    default:
      return RECONCILIATION_CAUSE_MAP[doc.cause].todo;
  }
}

/** Bút toán trích trước cuối năm cho hàng nhận hoặc giao trong kỳ, duyệt sau kỳ */
export const YEAR_END_ACCRUAL_ENTRIES: { situation: string; entry: string }[] = [
  { situation: 'Hàng đã nhận, chưa có hóa đơn', entry: 'Nợ 152 / Có 331' },
  {
    situation: 'Hàng đã nhận, hóa đơn đã ghi và đang treo 151',
    entry: 'Nợ 152 / Có 151, không vượt số dư 151 của nhà cung cấp (ghi Có 331 là tính nợ hai lần)',
  },
  { situation: 'Hàng đã giao, phiếu xuất duyệt sang năm sau', entry: 'Nợ 621 (TT133: 154) / Có 152, nhớ chọn công trình' },
];

export const YEAR_END_ACCRUAL_NOTE =
  'Ghi ngày cuối năm, đảo vào ngày đầu năm sau. Diễn giải ghi "Trích trước cuối năm"; phiếu trích và phiếu đảo chọn cùng vật tư.';
