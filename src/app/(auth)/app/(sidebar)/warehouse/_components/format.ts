import type { TagTone } from '@/components-remake';
export { money, num, refreshWarehouse } from '@/components/warehouse/utils/format';

export const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '–');

export const fmtDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';

export const RECEIPT_STATUS: Record<string, { label: string; tone: TagTone }> = {
  draft: { label: 'Chờ duyệt', tone: 'amber' },
  approved: { label: 'Đã duyệt', tone: 'green' },
  cancelled: { label: 'Đã hủy', tone: 'slate' },
};

// Mức đã trả của phiếu nhập; `none` không hiện nhãn
export const RETURN_STATUS: Record<string, { label: string; tone: TagTone }> = {
  partial: { label: 'Đã trả một phần', tone: 'orange' },
  full: { label: 'Đã trả toàn bộ', tone: 'violet' },
};

export const OFFCUT_STATUS: Record<string, { label: string; tone: TagTone }> = {
  available: { label: 'Sẵn sàng', tone: 'green' },
  reserved: { label: 'Đã giữ chỗ', tone: 'amber' },
  consumed: { label: 'Đã dùng hết', tone: 'slate' },
};
