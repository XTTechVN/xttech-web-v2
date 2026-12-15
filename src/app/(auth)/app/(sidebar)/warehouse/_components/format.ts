import type { TagTone } from '@/components-remake';
import type { ReceiptType, ReturnStatus } from '@/types';
export { money, num, refreshWarehouse } from '@/components/warehouse/utils/format';

export const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '–');

export const fmtDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';

export const RECEIPT_STATUS: Record<string, { label: string; tone: TagTone }> = {
  draft: { label: 'Chờ duyệt', tone: 'amber' },
  approved: { label: 'Đã duyệt', tone: 'green' },
  cancelled: { label: 'Đã hủy', tone: 'slate' },
};

type StatusTag = { label: string; tone: TagTone };

// Mức đã trả của phiếu gốc; `none` không hiện nhãn
const SUPPLIER_RETURN_STATUS: Record<string, StatusTag> = {
  partial: { label: 'Đã trả một phần', tone: 'orange' },
  full: { label: 'Đã trả toàn bộ', tone: 'violet' },
};

// Phiếu xuất: hàng quay về kho, không phải trả nhà cung cấp
const ISSUE_RETURN_STATUS: Record<string, StatusTag> = {
  partial: { label: 'Đã nhập lại một phần', tone: 'orange' },
  full: { label: 'Đã nhập lại toàn bộ', tone: 'violet' },
};

export const getReturnStatusTag = (r: { receiptType: ReceiptType; returnStatus: ReturnStatus | null }): StatusTag | undefined =>
  r.returnStatus ? (r.receiptType === 'export' ? ISSUE_RETURN_STATUS : SUPPLIER_RETURN_STATUS)[r.returnStatus] : undefined;

export const OFFCUT_STATUS: Record<string, { label: string; tone: TagTone }> = {
  available: { label: 'Sẵn sàng', tone: 'green' },
  reserved: { label: 'Đã giữ chỗ', tone: 'amber' },
  consumed: { label: 'Đã dùng hết', tone: 'slate' },
};
