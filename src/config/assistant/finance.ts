// APEX, module Tài chính (tra cứu; lập, sửa, duyệt, ghi sổ, hủy, xóa, bỏ ghi sổ phiếu; hóa đơn đầu vào): nhãn tương ứng gói `modules/finance` của backend
import type { AssistantCapabilityLabels, AssistantDraftKind, AssistantDraftKindLabels, AssistantDraftWarningCode, AssistantTableKind } from '@/types';
import { PARTNER_TYPE_MAP, VAT_RATE_MAP, VOUCHER_LINE_KIND_MAP, VOUCHER_STATUS_MAP, VOUCHER_TYPE_MAP } from '../finance';
import { fromStatusMap } from './to-enum-map';

export const financeCapabilities = {
  get_finance_overview: { running: 'Đang xem tổng quan tài chính', suggestions: ['Công ty còn bao nhiêu tiền?'] },
  get_cashflow: { running: 'Đang xem thu chi', suggestions: ['Thu chi tháng này'] },
  get_ledger_debts: { running: 'Đang xem công nợ', suggestions: ['Ai đang nợ công ty?'] },
  get_project_profit: { running: 'Đang xem lãi lỗ dự án', suggestions: ['Dự án nào đang lỗ?'] },
  get_vat_summary: { running: 'Đang xem thuế GTGT', suggestions: ['VAT quý này'] },
  get_tax_deadlines: { running: 'Đang xem hạn tờ khai', suggestions: ['Tờ khai nào sắp đến hạn?'] },
  find_finance_refs: { running: 'Đang tra tài khoản, hạng mục, nhà cung cấp', suggestions: [] },
  draft_create_voucher: { running: 'Đang soạn thẻ phiếu tài chính', suggestions: ['Lập phiếu chi tiền mặt giúp tôi', 'Lập phiếu thu từ khách hàng'] },
  draft_create_tax_invoice: { running: 'Đang soạn thẻ hóa đơn đầu vào', suggestions: ['Nhập hóa đơn đầu vào từ tệp XML'] },
  get_vouchers: { running: 'Đang xem phiếu tài chính', suggestions: ['Phiếu nào đang chờ ghi sổ?', 'Phiếu chi tiền mặt tháng này'] },
  draft_update_voucher: { running: 'Đang soạn thẻ sửa phiếu', suggestions: ['Sửa diễn giải của một phiếu nháp'] },
  draft_approve_internal_voucher: { running: 'Đang soạn thẻ duyệt nội bộ phiếu', suggestions: [] },
  draft_cashier_confirm_voucher: { running: 'Đang soạn thẻ thủ quỹ xác nhận', suggestions: [] },
  draft_post_voucher: { running: 'Đang soạn thẻ ghi sổ phiếu', suggestions: ['Ghi sổ phiếu đang chờ'] },
  draft_void_voucher: { running: 'Đang soạn thẻ hủy phiếu', suggestions: [] },
  draft_delete_voucher: { running: 'Đang soạn thẻ xóa phiếu', suggestions: [] },
  draft_unpost_voucher: { running: 'Đang soạn thẻ bỏ ghi sổ phiếu', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const financeDrafts = {
  'voucher.create': {
    title: 'Lập phiếu tài chính',
    confirmLabel: 'Lập phiếu nháp',
    done: 'Đã lập phiếu nháp. Chưa ghi sổ, cần ghi sổ trên màn Tài chính.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
  },
  'tax_invoice.create': {
    title: 'Nhập hóa đơn đầu vào',
    confirmLabel: 'Nhập hóa đơn',
    done: 'Đã nhập hóa đơn đầu vào.',
    linkLabel: 'Mở trang Thuế',
    listPath: '/app/finance/tax',
  },
  'voucher.update': {
    title: 'Sửa phiếu tài chính',
    confirmLabel: 'Sửa phiếu',
    done: 'Đã sửa phiếu. Phiếu vẫn là nháp, chưa ghi sổ.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
  },
  'voucher.approve': {
    title: 'Duyệt nội bộ phiếu',
    confirmLabel: 'Duyệt nội bộ',
    done: 'Đã duyệt nội bộ phiếu. Chưa ghi sổ.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
  },
  'voucher.cashier_confirm': {
    title: 'Thủ quỹ xác nhận phiếu',
    confirmLabel: 'Thủ quỹ xác nhận',
    done: 'Thủ quỹ đã xác nhận phiếu. Chưa ghi sổ.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
  },
  'voucher.post': {
    title: 'Ghi sổ phiếu',
    confirmLabel: 'Xác nhận ghi sổ',
    done: 'Đã ghi sổ cái.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
    danger: true,
    warnings: {
      cannot_undo: 'Ghi sổ là ghi vào sổ cái, không có nút hoàn tác ở đây. Muốn bỏ ghi sổ, hãy nhờ trợ lý hoặc làm ở màn Tài chính: cần quyền riêng và nêu lý do.',
    },
  },
  'voucher.void': {
    title: 'Hủy phiếu tài chính',
    confirmLabel: 'Xác nhận hủy phiếu',
    done: 'Đã hủy phiếu.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
    danger: true,
    warnings: {
      cannot_undo: 'Hủy phiếu không hoàn tác được: phiếu chuyển sang Đã hủy kèm lý do và hóa đơn gắn kèm bị gỡ ra khỏi phiếu.',
    },
  },
  'voucher.delete': {
    title: 'Xóa phiếu tài chính',
    confirmLabel: 'Xác nhận xóa phiếu',
    done: 'Đã xóa phiếu.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
    danger: true,
    warnings: {
      cannot_undo: 'Xóa phiếu không khôi phục được: phiếu biến mất khỏi danh sách. Muốn giữ dấu vết kèm lý do thì hãy hủy phiếu thay vì xóa.',
    },
  },
  'voucher.unpost': {
    title: 'Bỏ ghi sổ phiếu',
    confirmLabel: 'Xác nhận bỏ ghi sổ',
    done: 'Đã bỏ ghi sổ, phiếu về nháp.',
    linkLabel: 'Mở trang Tài chính',
    listPath: '/app/finance/cash',
    danger: true,
  },
} satisfies AssistantDraftKindLabels;

export const financeWarnings = {
  guessed_account: 'Có mục do trợ lý suy ra (tài khoản, hạng mục, dự án hoặc đối tượng): hãy kiểm các dòng đánh dấu "Cần kiểm" trước khi xác nhận.',
  cash_over_threshold: 'Chi tiền mặt trong ngày đạt ngưỡng phải thanh toán không dùng tiền mặt: khoản này có thể không được khấu trừ VAT.',
  negative_cash: 'Ghi sổ phiếu này sẽ làm quỹ tiền mặt âm.',
  vat_mismatch: 'Tiền thuế không khớp (giữa phiếu và hóa đơn đính kèm, hoặc ngay trong hóa đơn). Hãy đối chiếu số liệu.',
  missing_invoice: 'Phiếu đánh dấu có hóa đơn hợp lệ nhưng chưa đính kèm hóa đơn nào: sẽ bị chặn khi ghi sổ.',
  reverses_ledger: 'Gỡ bút toán khỏi sổ cái, phiếu về nháp; báo cáo và tờ khai chưa nộp của kỳ này sẽ thành lỗi thời.',
} satisfies Partial<Record<AssistantDraftWarningCode, string>>;

export const financeTables = {
  finance_overview: 'Tổng quan tài chính',
  cashflow: 'Thu chi theo tháng',
  ledger_debts: 'Công nợ theo sổ kế toán',
  project_profit: 'Lãi lỗ dự án',
  vat_summary: 'Thuế GTGT',
  vouchers: 'Phiếu tài chính',
};

export const financeEnums = {
  partnerType: fromStatusMap(PARTNER_TYPE_MAP),
  voucherType: fromStatusMap(VOUCHER_TYPE_MAP),
  // Nhãn ngắn (Nháp, Đã ghi sổ, Đã hủy) cho gọn trên thẻ
  voucherStatus: Object.fromEntries(Object.entries(VOUCHER_STATUS_MAP).map(([value, { label, shortLabel }]) => [value, shortLabel ?? label])),
  voucherLineKind: fromStatusMap(VOUCHER_LINE_KIND_MAP),
  invoiceEvidence: { valid_invoice: 'Có hóa đơn hợp lệ', no_invoice: 'Không có hóa đơn' },
  vatRate: fromStatusMap(VAT_RATE_MAP),
};

export const financeFields = {
  cashBalance: 'Tiền mặt',
  bankBalance: 'Tiền gửi ngân hàng',
  totalFunds: 'Tổng tiền',
  accountReceivable: 'Phải thu (TK 131)',
  accountPayable: 'Phải trả (TK 331)',
  revenue: 'Doanh thu',
  totalExpense: 'Chi phí',
  accountingProfit: 'Lãi trước thuế',
  periodMonth: 'Tháng',
  moneyIn: 'Thu',
  moneyOut: 'Chi',
  netFlow: 'Chênh lệch',
  runningBalance: 'Số dư cuối tháng',
  totalIn: 'Tổng thu',
  totalOut: 'Tổng chi',
  partnerName: 'Đối tượng',
  partnerType: 'Loại',
  ledgerBalance: 'Số dư nợ',
  ageToday: 'Ghi sổ hôm nay',
  age1To30: '1-30 ngày',
  age31To60: '31-60 ngày',
  age61To90: '61-90 ngày',
  ageOver90: 'Trên 90 ngày',
  dueNotYet: 'Trong hạn',
  overdue1To30: 'Quá hạn 1-30 ngày',
  overdue31To60: 'Quá hạn 31-60 ngày',
  overdue61To90: 'Quá hạn 61-90 ngày',
  overdueOver90: 'Quá hạn trên 90 ngày',
  noDue: 'Chưa có hạn',
  totalBalance: 'Tổng số dư',
  projectCode: 'Mã dự án',
  projectName: 'Dự án',
  grossProfit: 'Lãi/lỗ gộp',
  grossMargin: 'Biên lợi nhuận',
  collected: 'Đã thu',
  materialCost: 'Nguyên vật liệu',
  laborCost: 'Nhân công',
  overheadCost: 'Sản xuất chung',
  subcontractCost: 'Thuê ngoài',
  otherCost: 'Chi phí khác',
  nonDeductibleCost: 'Chi phí không được trừ',
  outputVat: 'Thuế đầu ra',
  inputVat: 'Thuế đầu vào',
  deductibleVat: 'Đầu vào được khấu trừ',
  vatPayable: 'Còn phải nộp',
  vatCarried: 'Chuyển kỳ sau',
  // Thẻ phiếu tài chính, hóa đơn đầu vào
  voucherType: 'Loại phiếu',
  voucherNo: 'Số phiếu',
  voucherStatus: 'Trạng thái',
  voucherDate: 'Ngày phiếu',
  postingDate: 'Ngày ghi sổ',
  partner: 'Đối tượng',
  attachmentCount: 'Số tệp đính kèm',
  createdBy: 'Người lập',
  approvalNote: 'Ghi chú duyệt',
  approvedBy: 'Người duyệt',
  cashierConfirmedAt: 'Thủ quỹ xác nhận lúc',
  postedBy: 'Người ghi sổ',
  postedAt: 'Ghi sổ lúc',
  changedFields: 'Trường đã đổi',
  bankAccount: 'Tài khoản ngân hàng',
  postingTemplate: 'Mẫu định khoản',
  invoiceEvidence: 'Hóa đơn',
  taxInvoices: 'Hóa đơn gắn kèm',
  lineCount: 'Số dòng định khoản',
  subtotalAmount: 'Tiền hàng',
  taxAmount: 'Tiền thuế GTGT',
  invoiceSeries: 'Ký hiệu hóa đơn',
  invoiceNumber: 'Số hóa đơn',
  invoiceDate: 'Ngày hóa đơn',
  invoiceTemplateCode: 'Mẫu số hóa đơn',
  partnerTaxCode: 'MST người bán',
  vatRate: 'Thuế suất GTGT',
  taxableAmount: 'Tiền hàng chưa thuế',
  vatAmount: 'Tiền thuế GTGT',
  taxPeriod: 'Kỳ kê khai',
  sourceFile: 'Tệp XML',
};

/** Nhãn riêng theo loại thẻ, thắng nhãn chung cùng khóa */
export const financeFieldsByKind: Partial<Record<AssistantDraftKind, Record<string, string>>> = {
  'voucher.create': { description: 'Diễn giải', contactName: 'Người nộp / nhận tiền', totalAmount: 'Tổng cộng' },
  'tax_invoice.create': { partnerName: 'Tên người bán', totalAmount: 'Tổng thanh toán' },
  'voucher.update': { description: 'Diễn giải', partnerType: 'Loại đối tượng', totalAmount: 'Tổng cộng' },
  'voucher.approve': { description: 'Diễn giải', totalAmount: 'Tổng cộng' },
  'voucher.cashier_confirm': { description: 'Diễn giải', totalAmount: 'Tổng cộng' },
  'voucher.post': { description: 'Diễn giải', totalAmount: 'Tổng cộng' },
  'voucher.void': { description: 'Diễn giải', totalAmount: 'Tổng cộng', reason: 'Lý do hủy phiếu' },
  'voucher.delete': { description: 'Diễn giải', totalAmount: 'Tổng cộng' },
  'voucher.unpost': { description: 'Diễn giải', totalAmount: 'Tổng cộng', reason: 'Lý do bỏ ghi sổ' },
};

/** Nhãn riêng theo loại bảng (bảng phiếu dùng "Diễn giải", không dùng "Mô tả" chung) */
export const financeFieldsByTable: Partial<Record<AssistantTableKind, Record<string, string>>> = {
  vouchers: { description: 'Diễn giải', totalAmount: 'Tổng cộng' },
};

/** Nhãn các trường của một dòng định khoản (`line{N}{Hậu tố}`), dùng khi gom thành nhóm "Dòng định khoản N" */
export const VOUCHER_LINE_FIELD_LABEL: Record<string, string> = {
  Kind: 'Loại dòng',
  Description: 'Diễn giải',
  DebitAccount: 'Nợ (TK)',
  CreditAccount: 'Có (TK)',
  Amount: 'Số tiền',
  CostItem: 'Hạng mục chi phí',
};

export const VOUCHER_LINE_TITLE = 'Dòng định khoản';
export const NEEDS_CHECK_LABEL = 'Cần kiểm';

/** Thẻ phiếu có trường `reason` do người dùng nêu: hiện nổi bật thành khối riêng thay vì một hàng thường */
export const VOUCHER_REASON_KINDS: AssistantDraftKind[] = ['voucher.void', 'voucher.unpost'];
/** Cảnh báo tô đậm đỏ ở thẻ nguy hiểm (`danger`): không hoàn tác được, bỏ ghi sổ */
export const DANGER_WARNING_CODES: AssistantDraftWarningCode[] = ['cannot_undo', 'reverses_ledger'];

// Thẻ sửa phiếu (cũ → mới)
/** Trường được xóa trắng: giá trị mới rỗng */
export const CHANGE_REMOVED_LABEL = 'Đã xóa';
/** Trường chưa có giá trị trước khi sửa */
export const CHANGE_EMPTY_LABEL = 'Chưa có';
export const CHANGE_ARROW_LABEL = 'đổi thành';
export const LINE_CHANGE_LABEL = { added: 'Dòng mới', removed: 'Dòng bị xóa', edited: 'Đã sửa' } as const;
