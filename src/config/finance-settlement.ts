import type {
  Disposition,
  LineType,
  SettlementRoundStatus,
  SettlementStatus,
  ShortageMode,
  SplitBasis,
  SuggestionConfidence,
} from '@/types';

type Tone = 'slate' | 'amber' | 'green' | 'blue' | 'violet';

export const LINE_TYPE_MAP: Record<LineType, { label: string; tone: Tone }> = {
  goods: { label: 'Hàng hóa', tone: 'blue' },
  promotion: { label: 'Khuyến mại', tone: 'violet' },
  discount: { label: 'Chiết khấu', tone: 'amber' },
  note: { label: 'Ghi chú', tone: 'slate' },
};

export const DISPOSITION_OPTIONS: { value: Disposition; label: string }[] = [
  { value: 'stock', label: 'Nhập kho' },
  { value: 'landed_cost', label: 'Cộng vào giá hàng' },
  { value: 'expense', label: 'Chi phí' },
  { value: 'ignore', label: 'Bỏ qua' },
];

export const SETTLEMENT_STATUS_MAP: Record<SettlementStatus, { label: string; tone: Tone }> = {
  unmatched: { label: 'Chưa đối chiếu', tone: 'amber' },
  in_transit: { label: 'Còn chờ hàng', tone: 'blue' },
  settled: { label: 'Đã đối chiếu', tone: 'green' },
};

export const SETTLEMENT_STATUS_OPTIONS = (Object.keys(SETTLEMENT_STATUS_MAP) as SettlementStatus[]).map((value) => ({
  value,
  label: SETTLEMENT_STATUS_MAP[value].label,
}));

export const SUGGESTION_CONFIDENCE_MAP: Record<SuggestionConfidence, string> = {
  exact: 'Đã ghép trước đây',
  code: 'Trùng mã hàng',
  similar: 'Gần giống',
};

export const SETTLEMENT_ROUND_STATUS_MAP: Record<SettlementRoundStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Chờ ghi sổ', tone: 'amber' },
  posted: { label: 'Đã ghi sổ', tone: 'green' },
  voided: { label: 'Đã hủy', tone: 'slate' },
};

export const SHORTAGE_MODE_MAP: Record<ShortageMode, string> = {
  in_transit: 'Hàng đang trên đường',
  claim: 'Nhà cung cấp giao thiếu, chờ giải quyết',
  write_off: 'Nhà cung cấp không giao, tính vào chi phí',
  compensation: 'Có người bồi thường',
};

export const SHORTAGE_MODE_OPTIONS = (Object.keys(SHORTAGE_MODE_MAP) as ShortageMode[]).map((value) => ({
  value,
  label: SHORTAGE_MODE_MAP[value],
}));

export const SPLIT_BASIS_MAP: Record<SplitBasis, string> = {
  order_amount: 'theo tiền trên đơn',
  reference_price: 'theo giá tham khảo',
  area: 'theo m²',
  manual: 'đã sửa tay',
};

/** Câu tiếng Việt cho mọi mã cảnh báo, mã chặn và mã lỗi; không bao giờ hiện mã ra màn hình */
export const SETTLEMENT_ISSUE_MAP: Record<string, string> = {
  // Cảnh báo
  WEIGHT_MISMATCH: 'Khối lượng trên hóa đơn lệch nhiều so với khối lượng tính từ số cây.',
  SHORTAGE_VAT_REVIEW: 'Thuế của phần hàng thiếu có thể không được khấu trừ, kế toán trưởng xem lại.',
  NEGATIVE_STOCK_LEDGER: 'Sổ kho có đoạn tồn âm, nên kiểm tra lại số liệu.',
  YEAR_END_CUTOFF: 'Chênh lệch vắt qua hai năm, kế toán trưởng cần xem khi lập báo cáo năm.',
  INVOICE_PERIOD_LOCKED: 'Kỳ của ngày hóa đơn đã khóa sổ. Nên mở khóa để ghi đúng ngày; nếu không sẽ ghi vào hôm nay.',
  INVOICE_PERIOD_TAX_FILED: 'Kỳ đã nộp tờ khai. Nếu hóa đơn này chưa có trong tờ khai đã nộp, dừng lại và chuyển kỳ khai thuế trước.',
  INVOICE_PERIOD_CLOSED: 'Tháng của hóa đơn đã kết chuyển, chứng từ hóa đơn sẽ ghi vào hôm nay.',
  CURRENT_PERIOD_CLOSED: 'Tháng này đã kết chuyển, cần chạy lại kết chuyển sau khi ghi.',
  RECEIPT_ZERO_PRICE: 'Có dòng phiếu nhập đơn giá 0.',
  UNLINKED_SUPPLIER_RETURN: 'Nhà cung cấp có phiếu trả hàng không gắn phiếu nhập.',
  UNBILLED_FLAG_KEPT: 'Kỳ đã đóng nên cờ chi phí không hóa đơn của phiếu nhập được giữ nguyên.',
  KG_SPLIT_BY_WEIGHT: 'Tiền dòng theo kg được chia theo khối lượng lý thuyết của từng loại.',
  KG_SPLIT_BY_STOCK_VALUE: 'Tiền dòng theo kg được chia theo giá trị đã nhập kho vì thiếu khối lượng. Cần ghi chú.',
  TAX_VOUCHER_KEPT: 'Thuế GTGT của hóa đơn vẫn được giữ trên sổ sau khi hủy. Chỉ có thể đối chiếu lại; nếu hóa đơn sai, liên hệ kế toán trưởng.',
  INVOICE_VOUCHER_VOIDED: 'Chứng từ hóa đơn (kể cả thuế GTGT) sẽ bị hủy theo.',
  INVOICE_VOUCHER_KEPT_COGS: 'Công trình đã kết chuyển giá vốn nên giữ chứng từ hóa đơn và đảo vào 632.',
  GLASS_ORDER_UNPRICED: 'Đơn kính chưa có giá, tiền lấy theo hóa đơn.',
  GLASS_AMOUNT_DIFFERS: 'Tiền trên đơn khác hóa đơn, sổ ghi theo hóa đơn.',
  GLASS_COST_OTHER_MONTH: 'Chi phí kính ghi sổ khác tháng nhận hàng. Muốn ghi đúng tháng, hãy mở kỳ đó hoặc đối chiếu riêng các đơn này.',
  // Chặn và lỗi
  GLASS_PRIOR_YEAR_SPLIT: 'Hãy đối chiếu riêng các đơn nhận trong năm cũ.',
  GLASS_SPLIT_REQUIRED: 'Không tự chia được tiền cho các đơn kính, hãy nhập tiền trước thuế từng đơn.',
  AMOUNT_EXCEEDED: 'Tiền nhập cho các đơn kính vượt số còn lại của dòng.',
  SOURCE_SETTLED: 'Đơn kính đã được đối chiếu với hóa đơn.',
  SUPPLIER_REQUIRED: 'Hóa đơn chưa gắn nhà cung cấp.',
  LINE_NOT_MAPPED: 'Còn dòng hàng chưa ghép vật tư kho.',
  NOT_FULLY_MATCHED: 'Còn phần hàng chưa khớp, hãy chọn cách xử lý.',
  INVOICE_LINES_MISMATCH: 'Tổng các dòng lệch với đầu hóa đơn.',
  QUANTITY_MISMATCH: 'Số lượng không khớp.',
  OVER_ALLOCATED: 'Số ghép vượt quá số còn lại.',
  NOTE_REQUIRED: 'Cần nhập ghi chú.',
  TAX_PERIOD_BEFORE_INVOICE: 'Kỳ khai thuế đang trước kỳ của ngày hóa đơn.',
  RECEIPT_VOUCHER_NOT_PAYABLE: 'Chứng từ của phiếu nhập hoặc đơn kính không ghi công nợ nhà cung cấp đúng cách.',
  RECEIPT_VOUCHER_AMOUNT_MISMATCH: 'Tiền chứng từ khác tiền phiếu nhập hoặc đơn kính.',
  RECEIPT_ALREADY_INVOICED: 'Phiếu nhập hoặc đơn kính đã gắn hóa đơn khác.',
  RECEIPT_SETTLED: 'Phiếu nhập hoặc đơn kính đã được đối chiếu.',
  RECEIPT_VOUCHER_DRAFT: 'Chứng từ của phiếu nhập hoặc đơn kính còn nháp, hãy ghi sổ trước.',
  PERIOD_LOCKED: 'Kỳ hiện tại đã khóa sổ.',
  PERIOD_TAX_FILED_LOCKED: 'Kỳ đã nộp tờ khai thuế.',
  SAME_ACCOUNT: 'Tài khoản Nợ và Có trùng nhau.',
  COA_NOT_SEEDED: 'Chưa khởi tạo hệ thống tài khoản.',
  SOURCE_NOT_POSTABLE: 'Phiếu này không được hạch toán.',
  SETTLEMENT_VOUCHER_SYSTEM_GENERATED: 'Chứng từ do đối chiếu tạo ra, chỉ hủy được từ màn đối chiếu.',
  MAKER_CHECKER_VIOLATION: 'Người lập hoặc sửa nháp không được tự ghi sổ.',
  INVOICE_IN_SETTLEMENT: 'Hóa đơn đang nằm trong một đối chiếu.',
  INVOICE_ALREADY_POSTED: 'Hóa đơn đã được ghi sổ bằng chứng từ khác.',
  SETTLEMENT_CHANGED: 'Kho vừa thay đổi, xem lại số trước khi ghi.',
  SETTLEMENT_HAS_LATER: 'Có vòng đối chiếu sau, hãy hủy vòng mới nhất trước.',
  SETTLEMENT_DRAFT_EXISTS: 'Hóa đơn này đã có nháp đối chiếu.',
  SOURCE_ALREADY_IMPORTED: 'Phiếu này vừa được người khác lập chứng từ.',
  WRONG_STATE: 'Hóa đơn không ở trạng thái đối chiếu được.',
};

export const getSettlementIssueText = (code: string, message?: string | null): string =>
  message || SETTLEMENT_ISSUE_MAP[code] || 'Có mục cần kiểm tra lại.';

/** Độ dài tối thiểu của lý do hủy đối chiếu và ghi chú xác nhận khóa kỳ */
export const SETTLEMENT_NOTE_MIN_REASON = 5;
