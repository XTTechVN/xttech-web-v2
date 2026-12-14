// APEX, module Hợp đồng và thu tiền: nhãn tương ứng gói `modules/contracts` của backend (chỉ tra cứu)
import type { AssistantCapabilityLabels, AssistantDraftKindLabels } from '@/types';
import { CONTRACT_KIND_MAP, CONTRACT_STATUS_MAP, PAYMENT_METHOD_MAP, PAYMENT_MILESTONE_STATUS_MAP } from '../quotation-contract';
import { fromStatusMap } from './to-enum-map';

export const contractCapabilities = {
  get_project_contracts: { running: 'Đang xem hợp đồng', suggestions: [] },
  get_project_payments: { running: 'Đang xem đợt thu', suggestions: ['Một dự án còn công nợ bao nhiêu?'] },
  draft_record_payment: { running: 'Đang soạn thẻ thu tiền', suggestions: [] },
  draft_create_contract: { running: 'Đang soạn thẻ lập hợp đồng', suggestions: [] },
  draft_send_contract_for_signing: { running: 'Đang soạn thẻ gửi link ký', suggestions: [] },
} satisfies AssistantCapabilityLabels;

export const contractDrafts = {
  'contract.create': { title: 'Lập hợp đồng', confirmLabel: 'Lập hợp đồng', done: 'Đã lập hợp đồng nháp, chưa gửi cho khách.', linkLabel: 'Mở dự án', listPath: '/app/projects' },
  'contract.send': { title: 'Gửi khách ký hợp đồng', confirmLabel: 'Gửi email', done: 'Đã gửi email link ký cho khách.', linkLabel: 'Mở dự án', listPath: '/app/projects', warnings: { cannot_undo: 'Email gửi đi không thu hồi được. Hợp đồng chuyển sang Đã gửi và khóa chỉnh sửa. Công ty chưa ký vào hợp đồng.', possible_duplicate: 'Hợp đồng này đã gửi trước đó. Gửi lại thì link cũ mất hiệu lực.' } },
  'payment.record': { title: 'Ghi thu tiền', confirmLabel: 'Ghi thu', done: 'Đã ghi khoản thu.', linkLabel: 'Mở dự án', listPath: '/app/projects', warnings: { cannot_undo: 'Ghi xong không xóa được. Muốn sửa phải ghi bút toán điều chỉnh trên màn dự án.', possible_duplicate: 'Ngày này dự án đã có khoản thu đúng số tiền này, hãy kiểm tra kẻo ghi hai lần.', image_shrunk: 'Ảnh chứng từ lưu bản thu nhỏ, không phải ảnh gốc.' } },
} satisfies AssistantDraftKindLabels;

export const contractTables = {
  project_contracts: 'Hợp đồng của dự án',
  project_payments: 'Đợt thu và công nợ',
};

export const contractEnums = {
  contractStatus: fromStatusMap(CONTRACT_STATUS_MAP),
  contractKind: CONTRACT_KIND_MAP,
  paymentStatus: fromStatusMap(PAYMENT_MILESTONE_STATUS_MAP),
  paymentMethod: PAYMENT_METHOD_MAP,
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
  installmentPlan: 'Các đợt thu',
  recipientEmail: 'Email nhận link',
  linkDays: 'Link dùng được (ngày)',
  paymentAmount: 'Số tiền thu',
  installmentRemaining: 'Đợt còn phải thu',
  remainingAfterPayment: 'Hợp đồng còn lại sau khi thu',
  paymentMethod: 'Hình thức',
  transactionDate: 'Ngày nhận tiền',
  bankReference: 'Mã giao dịch',
  note: 'Ghi chú',
};
