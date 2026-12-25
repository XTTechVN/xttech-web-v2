import { RETURN_BLOCKED_REASON_MAP } from '@/config';
import type { ReceiptReturnCreatePayload, WarehouseReceiptItem } from '@/types';
import { fmtDate, num } from '../format';

/** supplier = trả NCC từ phiếu nhập; issue = nhập lại kho từ phiếu xuất */
export type ReturnKind = 'supplier' | 'issue';

// Số lượng làm tròn 3 số lẻ như máy chủ
const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function parseReturnQty(raw: string | undefined): number {
  const trimmed = raw?.trim();
  if (!trimmed) return 0;
  const qty = round3(Number(trimmed));
  return Number.isFinite(qty) && qty > 0 ? qty : 0;
}

export const lineReturnTotal = (quantity: number, unitPrice: number) => Math.round(quantity * unitPrice);

/** Lý do một dòng của phiếu gốc không trả được; null nếu còn trả được */
export function lockReason(item: WarehouseReceiptItem, kind: ReturnKind): string | null {
  const isSupplier = kind === 'supplier';
  if (isSupplier && (item.offcutId || item.offcutLengthMm)) return 'Dòng nhôm thừa (đề-xê) không trả được.';
  if (item.returnBlockedReason) return RETURN_BLOCKED_REASON_MAP[item.returnBlockedReason];
  if (!item.itemId && !item.offcutId) return 'Vật tư không còn trong kho nên không trả được.';
  if (item.returnableQuantity <= 0) {
    if (item.pendingReturnQuantity > 0) {
      return `Số còn lại đang nằm trong phiếu ${isSupplier ? 'trả' : 'nhập lại'} chờ duyệt.`;
    }
    return isSupplier ? 'Đã trả đủ số lượng.' : 'Đã nhập lại đủ số lượng.';
  }
  // Nhập lại kho không cần tồn
  if (isSupplier && item.availableStock != null && item.availableStock <= 0) return 'Vật tư đã hết tồn khả dụng.';
  return null;
}

/** Một nguồn hàng của dòng gốc: phần chưa có hóa đơn hoặc phần của một hóa đơn */
export interface ReturnSource {
  key: string;
  taxInvoiceId: number | null;
  invoiceNumber: string | null;
  label: string;
  max: number;
  unitPrice: number;
  vatUnitAmount: number;
}

// Nhập lại kho và phần chưa có hóa đơn dùng khóa là id dòng
export function returnSources(item: WarehouseReceiptItem, kind: ReturnKind): ReturnSource[] {
  const isSupplier = kind === 'supplier';
  const plain: ReturnSource = {
    key: String(item.id),
    taxInvoiceId: null,
    invoiceNumber: null,
    label: 'Chưa có hóa đơn',
    max: isSupplier ? item.unmatchedReturnableQuantity : item.returnableQuantity,
    unitPrice: item.unitPrice,
    vatUnitAmount: 0,
  };
  const settled = (isSupplier ? item.settledReturnSources : []).map((s) => ({
    key: `${item.id}:${s.taxInvoiceId}`,
    taxInvoiceId: s.taxInvoiceId,
    invoiceNumber: s.invoiceNumber,
    label: `HĐ ${[s.invoiceSeries, s.invoiceNumber].filter(Boolean).join(' ')} · ${fmtDate(s.invoiceDate)}`,
    max: s.returnableQuantity,
    unitPrice: s.unitPrice,
    vatUnitAmount: s.vatUnitAmount,
  }));
  return [plain, ...settled].filter((s) => s.max > 0);
}

// Đổi số lượng đang nhập thành dòng gửi đi, kèm lỗi theo từng nguồn và tổng tiền, thuế tạm tính
export function checkReturnLines(items: WarehouseReceiptItem[], quantities: Record<string, string>, kind: ReturnKind) {
  const lines: ReceiptReturnCreatePayload['lines'] = [];
  const errors: Record<string, string> = {};
  const entered: { item: WarehouseReceiptItem; key: string }[] = [];
  const byItem = new Map<number, number>();
  // Một phiếu trả chỉ lấy hàng của một hóa đơn
  let invoice: ReturnSource | null = null;
  let total = 0;
  let vat = 0;

  for (const item of items) {
    if (lockReason(item, kind)) continue;
    for (const source of returnSources(item, kind)) {
      const raw = quantities[source.key]?.trim();
      if (!raw) continue;
      // Đề-xê chỉ trả nguyên thanh: gửi đúng số lượng của dòng gốc
      const quantity = item.offcutId ? item.quantity : parseReturnQty(raw);
      if (quantity <= 0) {
        errors[source.key] = 'Số lượng phải lớn hơn 0';
        continue;
      }
      if (quantity > source.max) errors[source.key] = `Chỉ còn trả được ${num(source.max)}`;
      if (source.taxInvoiceId) invoice ??= source;
      entered.push({ item, key: source.key });
      if (item.itemId) byItem.set(item.itemId, round3((byItem.get(item.itemId) ?? 0) + quantity));
      lines.push({ sourceLineId: item.id, quantity, ...(source.taxInvoiceId ? { taxInvoiceId: source.taxInvoiceId } : {}) });
      total += lineReturnTotal(quantity, source.unitPrice);
      vat += lineReturnTotal(quantity, source.vatUnitAmount);
    }
  }

  // Trả NCC: một vật tư có thể nằm ở nhiều dòng, nhiều nguồn; tồn khả dụng phải đủ cho tổng
  for (const { item, key } of kind === 'supplier' ? entered : []) {
    const sum = item.itemId ? (byItem.get(item.itemId) ?? 0) : 0;
    if (!errors[key] && item.availableStock != null && sum > item.availableStock) {
      errors[key] = `Tổng trả ${num(sum)} vượt tồn khả dụng ${num(item.availableStock)}`;
    }
  }

  return { lines, errors, total, vat, invoice: invoice as ReturnSource | null };
}
