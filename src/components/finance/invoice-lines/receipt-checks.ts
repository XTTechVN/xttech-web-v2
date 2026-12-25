import type { ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import type { WarehouseReceipt, WarehouseSupplier } from '@/types';

/** NCC điền sẵn phải có trong ô chọn; không dùng được thì để trống và nói lý do */
export function resolveSupplier(
  prefill: ReceiptPrefill,
  loaded: WarehouseSupplier[] | undefined,
): { id: number | null; options: WarehouseSupplier[]; notice: string | null } {
  const { supplierId, supplierName } = prefill;
  const options = loaded ?? [];
  if (!supplierId) return { id: null, options, notice: 'Hóa đơn chưa gắn nhà cung cấp, hãy chọn trước khi lưu.' };
  const name = supplierName || `NCC #${supplierId}`;
  if (!loaded) {
    // Không xem được danh mục: vẫn hiện đúng tên NCC trên hóa đơn, máy chủ kiểm khi lưu
    const fallback: WarehouseSupplier = { id: supplierId, code: '', name, supplierType: 'accessory', phone: '', paymentTermDays: null, isActive: true, createdAt: '' };
    return { id: supplierId, options: [fallback], notice: null };
  }
  const found = loaded.find((s) => s.id === supplierId);
  const reason = !found
    ? 'không còn trong danh mục'
    : !found.isActive
      ? 'đã ngưng giao dịch'
      : found.supplierType === 'door_set'
        ? 'là nhà cung cấp cửa bộ, không dùng cho phiếu kho'
        : null;
  return reason
    ? { id: null, options, notice: `Nhà cung cấp "${name}" ${reason}. Hãy chọn nhà cung cấp khác.` }
    : { id: supplierId, options, notice: null };
}

/** Phiếu chưa hủy, cùng NCC, ghi chú mang đúng ký hiệu/số hóa đơn (số 12 không khớp số 123) */
export const findSameInvoiceReceipts = (receipts: WarehouseReceipt[], prefill: ReceiptPrefill) =>
  receipts.filter((r) => {
    const note = r.note ?? '';
    const at = note.indexOf(prefill.note);
    if (at < 0 || /\d/.test(note.charAt(at + prefill.note.length))) return false;
    return r.status !== 'cancelled' && (!prefill.supplierId || r.supplierId === prefill.supplierId);
  });
