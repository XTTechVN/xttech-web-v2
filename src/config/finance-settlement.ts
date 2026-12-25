import type {
  AdjustmentReason,
  Disposition,
  FreightMethod,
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

export const ADJUSTMENT_REASON_MAP: Record<AdjustmentReason, string> = {
  price_tax: 'Sửa sai giá, thuế',
  discount: 'Giảm giá, chiết khấu',
  missing_goods: 'Giảm tiền cho hàng không giao',
  info_only: 'Chỉ sửa tên, địa chỉ (không ghi sổ)',
  returned_goods: 'Trả lại hàng',
};

export const ADJUSTMENT_REASON_OPTIONS = (Object.keys(ADJUSTMENT_REASON_MAP) as AdjustmentReason[]).map((value) => ({
  value,
  label: ADJUSTMENT_REASON_MAP[value],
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
  TAX_VOUCHER_KEPT: 'Thuế GTGT của hóa đơn vẫn được giữ trên sổ sau khi hủy. Có thể đối chiếu lại; nếu hóa đơn sai, mở lại kỳ của chứng từ thuế rồi gỡ ở Lịch sử đối chiếu, hoặc nhờ kế toán trưởng.',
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
  SETTLEMENT_HAS_RETURN: 'Đã có phiếu trả hàng theo hóa đơn này nên không hủy đối chiếu được.',
  RETURN_QTY_EXCEEDED: 'Số trả vượt số còn trả được.',
  RETURN_INVOICE_INVALID: 'Hóa đơn chọn không hợp lệ. Một phiếu trả chỉ lấy hàng của một hóa đơn.',
  SETTLEMENT_DRAFT_EXISTS: 'Hóa đơn này đã có nháp đối chiếu.',
  SOURCE_ALREADY_IMPORTED: 'Phiếu này vừa được người khác lập chứng từ.',
  WRONG_STATE: 'Hóa đơn không ở trạng thái đối chiếu được.',
  // Hóa đơn điều chỉnh
  INVOICE_IS_ADJUSTMENT: 'Đây là hóa đơn điều chỉnh, ghi ở màn điều chỉnh, không chọn phiếu nhập.',
  ORIGINAL_INVOICE_REQUIRED: 'Sửa hóa đơn, chọn hóa đơn gốc rồi quay lại.',
  ORIGINAL_HAS_ADJUSTMENT: 'Hủy (hoặc xóa nháp) hóa đơn điều chỉnh trước.',
  ADJUSTMENT_HAS_LATER: 'Hủy điều chỉnh mới hơn trước.',
  ADJUSTMENT_HAS_RETURN: 'Đã có phiếu trả hàng nên không làm tiếp được. Nếu đây là hóa đơn trả hàng, chọn lý do Trả lại hàng.',
  // Hóa đơn trả hàng (máy chủ trả câu kèm số tiền)
  RETURN_TAX_NO_RETURN:
    'Hóa đơn gốc chưa có hàng trả nào đã duyệt để ghi giảm thuế. Nếu hàng trả trước lúc đối chiếu, lập chứng từ tay Nợ 331 / Có 1331 rồi gắn vào hóa đơn này.',
  RETURN_TAX_EXCEEDS: 'Số tiền trên hóa đơn vượt phần còn được ghi giảm của hàng đã trả.',
  RETURN_TAX_BELOW: 'Thuế trên hóa đơn thấp hơn thuế của hàng đã trả, phần còn lại vẫn chờ hóa đơn.',
  RETURN_AMOUNT_MISMATCH: 'Tiền hàng trên hóa đơn khác tiền của phiếu trả.',
  ADJUSTMENT_DRAFT_EXISTS: 'Đã có bản ghi cho hóa đơn này. Mở bản đó.',
  ADJUSTMENT_NOTHING_PENDING:
    'Hóa đơn gốc không còn hàng nào đang chờ về. Nếu nhà cung cấp giảm giá cho hàng đã giao, hãy sửa hóa đơn này và đổi lý do sang giảm giá hoặc sửa sai giá, thuế.',
  ADJUSTMENT_MISSING_MISMATCH:
    'Số tiền giảm (chưa thuế) phải đúng bằng phần hàng còn thiếu. Nếu một phần sẽ giao sau, hãy chờ hàng về, đối chiếu xong rồi ghi hóa đơn này. Nếu nhà cung cấp chỉ giảm một phần và không giao nữa, báo kế toán xử lý, vì ghi tay không tự xóa được khoản còn chờ hàng.',
  ADJUSTMENT_MISSING_UNSUPPORTED:
    'Hóa đơn gốc có phí vận chuyển hoặc có thuế không được khấu trừ nên phần mềm chưa tự ghi được. Báo kế toán xử lý.',
  ORIGINAL_HAS_DRAFT: 'Hóa đơn gốc còn bản nháp đối chiếu. Xóa nháp đó rồi quay lại.',
  // Cước chở hàng (câu có chỗ điền mã phiếu, tên hàng do máy chủ trả)
  FREIGHT_INVOICE_INVALID: 'Chỉ ghi cước cho hóa đơn đầu vào đang hiệu lực, không phải hóa đơn điều chỉnh.',
  FREIGHT_NOT_POSITIVE:
    'Tiền cước phải lớn hơn 0. Nếu bên vận chuyển giảm cước, nhờ kế toán ghi giảm chi phí; không ghi vào tài khoản kho.',
  FREIGHT_HAS_SETTLEMENT: 'Hóa đơn này đang đối chiếu. Xóa nháp hoặc hủy đối chiếu rồi quay lại.',
  INVOICE_IS_FREIGHT: 'Hóa đơn này đang được ghi là cước chở hàng. Muốn xử lý cách khác, hãy xóa nháp hoặc hủy ghi cước trước.',
  FREIGHT_EXISTS: 'Đã có bản ghi cước cho hóa đơn này. Mở bản đó.',
  FREIGHT_HAS_ADJUSTMENT_INVOICE:
    'Hóa đơn cước này đã có hóa đơn điều chỉnh. Nhờ kế toán ghi phần chênh vào chi phí, không ghi vào tài khoản kho.',
  ORIGINAL_IS_FREIGHT:
    'Hóa đơn gốc là cước đã cộng vào giá hàng nên chưa điều chỉnh tại đây được. Nhờ kế toán ghi phần chênh vào chi phí, không ghi vào tài khoản kho.',
  FREIGHT_ZERO_WEIGHT:
    "Mọi dòng đã chọn đều có đơn giá 0 đồng nên không chia theo giá trị được. Hãy chọn 'Nhập tay' hoặc 'Theo khối lượng'.",
};

export const FREIGHT_METHOD_MAP: Record<FreightMethod, string> = {
  value: 'Theo giá trị',
  weight: 'Theo khối lượng',
  manual: 'Nhập tay',
};

export const FREIGHT_METHOD_OPTIONS = (Object.keys(FREIGHT_METHOD_MAP) as FreightMethod[]).map((value) => ({
  value,
  label: FREIGHT_METHOD_MAP[value],
}));

/** Câu riêng khi ghi cước, khác câu chung của đối chiếu */
export const FREIGHT_ERROR_MAP: Record<string, string> = {
  WRONG_STATE: 'Số liệu vừa thay đổi. Tải lại trang, xem trước rồi ghi sổ lại.',
  SETTLEMENT_CHANGED: 'Số liệu vừa thay đổi. Tải lại trang, xem trước rồi ghi sổ lại.',
};

/** Lỗi khi gỡ chứng từ thuế còn giữ */
export const RELEASE_TAX_ERROR_MAP: Record<string, string> = {
  WRONG_STATE: 'Chỉ gỡ được khi đối chiếu đã hủy và hóa đơn không còn đối chiếu nào đang ghi sổ.',
  TAX_VOUCHER_NOT_KEPT: 'Hóa đơn này không còn chứng từ thuế nào để gỡ.',
  TAX_VOUCHER_HAS_OTHER_LINES:
    'Chứng từ này ngoài thuế GTGT còn ghi tiền hàng hoặc chi phí nên không gỡ tự động được. Nhờ kế toán trưởng xử lý.',
  // Máy chủ trả kèm tháng cụ thể
  TAX_VOUCHER_PERIOD_NOT_OPEN:
    'Tháng còn khóa sổ, đã nộp tờ khai hoặc đã kết chuyển. Cần mở khóa và hủy kết chuyển tháng đó rồi mới gỡ; tháng đã nộp tờ khai thì không gỡ.',
};

export const RELEASE_TAX_GUIDE =
  'Thuế GTGT của hóa đơn này còn trên sổ vì lúc hủy, kỳ đã đóng. Khi kỳ đã mở lại, bạn có thể gỡ để sửa hoặc hủy hóa đơn. Nếu hóa đơn đúng, chỉ cần đối chiếu lại, không cần gỡ.';

export const getSettlementIssueText = (code: string, message?: string | null): string =>
  message || SETTLEMENT_ISSUE_MAP[code] || 'Có mục cần kiểm tra lại.';

/** Cách sửa khi phiếu trả hàng lập nhầm (phiếu trả đã duyệt không hủy được) */
export const SETTLEMENT_RETURN_FIX_STEPS = [
  'Lập phiếu nhập kho, lý do "Điều chỉnh", chọn đúng nhà cung cấp, số lượng và đơn giá đúng bằng dòng đã trả.',
  'Duyệt phiếu nhập. Khi ghi chứng từ, kế toán đổi tài khoản Có sang 331 của nhà cung cấp đó. Giá trị lớn có thể cần đính kèm chứng từ và người duyệt.',
];
export const SETTLEMENT_RETURN_FIX_NOTE =
  'Phần đã trả nhầm vẫn tính là đã trả của hóa đơn gốc. Đơn giá làm tròn nên tổng tiền có thể lệch vài đồng.';

/** Độ dài tối thiểu của lý do hủy đối chiếu và ghi chú xác nhận khóa kỳ */
export const SETTLEMENT_NOTE_MIN_REASON = 5;
