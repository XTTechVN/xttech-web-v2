// Trợ lý XT, module Hợp đồng và thu tiền: nhãn tương ứng gói `modules/contracts` của backend (chỉ tra cứu)
import type { AssistantCapabilityLabels } from '@/types';
import { CONTRACT_KIND_MAP, CONTRACT_STATUS_MAP, PAYMENT_MILESTONE_STATUS_MAP } from '../quotation-contract';
import { fromStatusMap } from './to-enum-map';

export const contractCapabilities = {
  get_project_contracts: { running: 'Đang xem hợp đồng', suggestions: [] },
  get_project_payments: { running: 'Đang xem đợt thu', suggestions: ['Một dự án còn công nợ bao nhiêu?'] },
} satisfies AssistantCapabilityLabels;

export const contractTables = {
  project_contracts: 'Hợp đồng của dự án',
  project_payments: 'Đợt thu và công nợ',
};

export const contractEnums = {
  contractStatus: fromStatusMap(CONTRACT_STATUS_MAP),
  contractKind: CONTRACT_KIND_MAP,
  paymentStatus: fromStatusMap(PAYMENT_MILESTONE_STATUS_MAP),
};

export const contractFields = {
  contractCode: 'Hợp đồng',
  contractName: 'Tên hợp đồng',
  contractKind: 'Loại',
  contractStatus: 'Trạng thái',
  contractDate: 'Ngày hợp đồng',
  contractValue: 'Giá trị',
  paidAmount: 'Đã thu',
  remainingAmount: 'Còn lại',
  milestoneOrder: 'Đợt',
  installmentName: 'Nội dung đợt',
  percentage: 'Tỷ lệ',
  paymentDueDate: 'Hạn thu',
  paymentStatus: 'Tình trạng',
  expectedAmount: 'Phải thu',
  totalContractValue: 'Tổng giá trị hợp đồng',
  totalCollected: 'Tổng đã thu',
  remainingDebt: 'Công nợ còn lại',
};
