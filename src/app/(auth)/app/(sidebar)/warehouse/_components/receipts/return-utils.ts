import { RETURN_BLOCKED_REASON_MAP } from '@/config';
import type { ReceiptReturnCreatePayload, WarehouseReceiptItem } from '@/types';
import { num } from '../format';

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
    if (isSupplier && item.returnedQuantity < item.quantity) {
      return 'Số còn lại đã đối chiếu với hóa đơn. Hủy đối chiếu trước khi trả.';
    }
    return isSupplier ? 'Đã trả đủ số lượng.' : 'Đã nhập lại đủ số lượng.';
  }
  // Nhập lại kho không cần tồn
  if (isSupplier && item.availableStock != null && item.availableStock <= 0) return 'Vật tư đã hết tồn khả dụng.';
  return null;
}

// Đổi số lượng đang nhập thành dòng gửi đi, kèm lỗi theo từng dòng và tổng tiền tạm tính
export function checkReturnLines(items: WarehouseReceiptItem[], quantities: Record<number, string>, kind: ReturnKind) {
  const lines: ReceiptReturnCreatePayload['lines'] = [];
  const errors: Record<number, string> = {};
  const entered: { item: WarehouseReceiptItem; quantity: number }[] = [];
  const byItem = new Map<number, number>();
  let total = 0;

  for (const item of items) {
    const raw = quantities[item.id]?.trim();
    if (!raw || lockReason(item, kind)) continue;
    // Đề-xê chỉ trả nguyên thanh: gửi đúng số lượng của dòng gốc
    const quantity = item.offcutId ? item.quantity : parseReturnQty(raw);
    if (quantity <= 0) {
      errors[item.id] = 'Số lượng phải lớn hơn 0';
      continue;
    }
    if (quantity > item.returnableQuantity) errors[item.id] = `Chỉ còn trả được ${num(item.returnableQuantity)}`;
    entered.push({ item, quantity });
    if (item.itemId) byItem.set(item.itemId, round3((byItem.get(item.itemId) ?? 0) + quantity));
    lines.push({ sourceLineId: item.id, quantity });
    total += lineReturnTotal(quantity, item.unitPrice);
  }

  // Trả NCC: một vật tư có thể nằm ở nhiều dòng, tồn khả dụng phải đủ cho tổng các dòng
  for (const { item } of kind === 'supplier' ? entered : []) {
    const sum = item.itemId ? (byItem.get(item.itemId) ?? 0) : 0;
    if (!errors[item.id] && item.availableStock != null && sum > item.availableStock) {
      errors[item.id] = `Tổng trả ${num(sum)} vượt tồn khả dụng ${num(item.availableStock)}`;
    }
  }

  return { lines, errors, total };
}
