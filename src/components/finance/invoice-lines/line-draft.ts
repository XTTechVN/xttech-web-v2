import { itemPatch, newRow, type ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import { money } from '@/components/warehouse/utils/format';
import { toBackendUnit } from '@/components/warehouse/utils/unit-mapping';
import type { Disposition, ItemSuggestion, LineMappingItem, TaxInvoice, TaxInvoiceLine, WarehouseItem } from '@/types';

export interface LineDraft {
  disposition: Disposition;
  warehouseItemId: number | null;
  /** Giữ chuỗi để gõ được số lẻ */
  conversionFactor: string;
  expenseAccountId: number | null;
  projectId: number | null;
  remember: boolean;
}

/** Hệ số khi chọn vật tư: theo gợi ý; không có thì chỉ tự điền 1 khi đơn vị trùng nhau */
export const defaultFactor = (line: TaxInvoiceLine, unit: string, suggested?: number | null) => {
  if (suggested) return String(suggested);
  return line.unitText && toBackendUnit(line.unitText) === unit ? '1' : '';
};

export const pickSuggestion = (line: TaxInvoiceLine, s: ItemSuggestion): Partial<LineDraft> => ({
  warehouseItemId: s.warehouseItemId,
  conversionFactor: defaultFactor(line, s.unit, s.conversionFactor),
});

export const toDraft = (line: TaxInvoiceLine, canRemember: boolean, canEdit: boolean): LineDraft => {
  const draft: LineDraft = {
    disposition: line.disposition,
    warehouseItemId: line.warehouseItemId,
    conversionFactor: line.conversionFactor ? String(line.conversionFactor) : '',
    expenseAccountId: line.expenseAccountId,
    projectId: line.projectId,
    // Dòng đã ghép từ trước chỉ nhớ lại khi người dùng đổi, tránh ghi đè bản ghép mới hơn
    remember: canRemember && !line.warehouseItemId,
  };
  // Gợi ý đã ghép trước đây được điền sẵn, người dùng vẫn phải bấm lưu
  const exact = line.suggestions.find((s) => s.confidence === 'exact');
  return canEdit && line.disposition === 'stock' && !line.warehouseItemId && exact ? { ...draft, ...pickSuggestion(line, exact) } : draft;
};

export const isLineDirty = (line: TaxInvoiceLine, d: LineDraft) =>
  d.disposition !== line.disposition ||
  d.warehouseItemId !== line.warehouseItemId ||
  (Number(d.conversionFactor) || null) !== line.conversionFactor ||
  d.expenseAccountId !== line.expenseAccountId ||
  d.projectId !== line.projectId;

export const draftError = (d: LineDraft): string | null => {
  if (d.disposition === 'stock' && d.warehouseItemId && !(Number(d.conversionFactor) > 0)) return 'Nhập hệ số quy đổi lớn hơn 0';
  if (d.disposition === 'expense' && !d.expenseAccountId) return 'Chọn tài khoản chi phí';
  return null;
};

export const toMappingItem = (lineId: number, d: LineDraft): LineMappingItem => {
  const isStock = d.disposition === 'stock' && d.warehouseItemId !== null;
  const isExpense = d.disposition === 'expense';
  return {
    lineId,
    disposition: d.disposition,
    warehouseItemId: isStock ? d.warehouseItemId : null,
    conversionFactor: isStock ? Number(d.conversionFactor) : null,
    expenseAccountId: isExpense ? d.expenseAccountId : null,
    projectId: isExpense ? d.projectId : null,
    remember: isStock && d.remember,
  };
};

/** Số lượng kho theo 3 chữ số lẻ như phiếu kho */
export const stockQuantity = (quantity: number | null, factor: number) => Math.round((quantity ?? 0) * factor * 1000) / 1000;

/** Chia `total` theo tỷ trọng `weights` kiểu lũy kế để tổng các phần khớp đúng `total` */
const allocate = (total: number, weights: number[]): number[] => {
  const sum = weights.reduce((acc, w) => acc + w, 0);
  let cumulative = 0;
  let done = 0;
  return weights.map((weight) => {
    cumulative += weight;
    const upTo = sum > 0 ? Math.round((total * cumulative) / sum) : 0;
    const share = upTo - done;
    done = upTo;
    return share;
  });
};

/** Chiết khấu luôn làm giảm giá hàng, kể cả khi hóa đơn ghi số dương */
const signedAmount = (line: TaxInvoiceLine) => (line.lineType === 'discount' ? -Math.abs(line.amount) : line.amount);

/** Dòng phiếu nhập từ các dòng "Nhập kho" đã lưu, đã cộng/trừ chiết khấu và phí; còn dòng không lập được thì trả lý do */
export function buildReceiptPrefill(
  invoice: TaxInvoice,
  lines: TaxInvoiceLine[],
  items: WarehouseItem[],
): { prefill: ReceiptPrefill } | { error: string } {
  const stock = lines.filter((l) => l.disposition === 'stock');
  if (!stock.length) return { error: 'Hóa đơn không có dòng nào chọn "Nhập kho".' };
  const byId = new Map(items.map((i) => [i.id, i]));
  const unmapped = stock.filter((l) => !l.warehouseItemId || !l.conversionFactor || !byId.has(l.warehouseItemId));
  if (unmapped.length) return { error: `Chưa ghép vật tư kho ở dòng ${unmapped.map((l) => l.lineNo).join(', ')}.` };
  const invalid = stock.filter((l) => !(stockQuantity(l.quantity, l.conversionFactor ?? 0) > 0) || l.amount < 0);
  if (invalid.length) return { error: `Dòng ${invalid.map((l) => l.lineNo).join(', ')} thiếu số lượng hoặc tiền âm, hãy đổi cách xử lý.` };

  const landed = lines.filter((l) => l.disposition === 'landed_cost').reduce((sum, l) => sum + signedAmount(l), 0);
  const shares = allocate(landed, stock.map((l) => l.amount));
  if (landed !== 0 && !stock.some((l) => l.amount > 0)) return { error: 'Không có tiền hàng để phân bổ chiết khấu, phí.' };
  if (stock.some((l, i) => l.amount + shares[i] < 0)) return { error: 'Chiết khấu lớn hơn tiền hàng nhập kho.' };

  const rows = stock.flatMap((line, index) => {
    const item = line.warehouseItemId ? byId.get(line.warehouseItemId) : undefined;
    if (!item) return [];
    const quantity = stockQuantity(line.quantity, line.conversionFactor ?? 0);
    const unitPrice = Math.round((line.amount + shares[index]) / quantity);
    return [newRow({ ...itemPatch(item), colorName: item.colorName ?? '', quantity, unitPrice })];
  });

  const notices: string[] = [];
  if (landed !== 0) notices.push(`Đã phân bổ ${money(landed)} chiết khấu, phí vào đơn giá theo tỷ trọng tiền hàng.`);
  const expenses = lines.filter((l) => l.disposition === 'expense');
  if (expenses.length) {
    const total = expenses.reduce((sum, l) => sum + signedAmount(l), 0);
    notices.push(`Dòng chi phí ${expenses.map((l) => l.lineNo).join(', ')} (${money(total)}) không vào phiếu nhập.`);
  }

  return {
    prefill: {
      supplierId: invoice.supplierId,
      supplierName: invoice.supplierName ?? invoice.partnerName,
      note: `Theo hóa đơn ${invoice.invoiceSeries}/${invoice.invoiceNumber}`,
      invoiceGoodsAmount: invoice.taxableAmount,
      notices,
      rows,
    },
  };
}
