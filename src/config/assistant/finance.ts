// Trợ lý XT, module Tài chính (chỉ tra cứu): nhãn tương ứng gói `modules/finance` của backend
import type { AssistantCapabilityLabels } from '@/types';
import { PARTNER_TYPE_MAP } from '../finance';
import { fromStatusMap } from './to-enum-map';

export const financeCapabilities = {
  get_finance_overview: { running: 'Đang xem tổng quan tài chính', suggestions: ['Công ty còn bao nhiêu tiền?'] },
  get_cashflow: { running: 'Đang xem thu chi', suggestions: ['Thu chi tháng này'] },
  get_ledger_debts: { running: 'Đang xem công nợ', suggestions: ['Ai đang nợ công ty?'] },
  get_project_profit: { running: 'Đang xem lãi lỗ dự án', suggestions: ['Dự án nào đang lỗ?'] },
  get_vat_summary: { running: 'Đang xem thuế GTGT', suggestions: ['VAT quý này'] },
  get_tax_deadlines: { running: 'Đang xem hạn tờ khai', suggestions: ['Tờ khai nào sắp đến hạn?'] },
} satisfies AssistantCapabilityLabels;

export const financeTables = {
  finance_overview: 'Tổng quan tài chính',
  cashflow: 'Thu chi theo tháng',
  ledger_debts: 'Công nợ theo sổ kế toán',
  project_profit: 'Lãi lỗ dự án',
  vat_summary: 'Thuế GTGT',
};

export const financeEnums = {
  partnerType: fromStatusMap(PARTNER_TYPE_MAP),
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
};
