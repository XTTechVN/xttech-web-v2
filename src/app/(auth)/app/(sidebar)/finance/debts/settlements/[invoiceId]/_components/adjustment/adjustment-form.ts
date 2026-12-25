import { VAT_RATE_MAP } from '@/config/finance';
import type { AdjustmentWorkspace, AdjustmentWorkspaceLine, PurchaseAdjustmentInput, VatRate } from '@/types';

export interface AdjustmentFormLine {
  amount: number;
  vatAmount: number;
  /** Người dùng đã tự sửa thuế thì không gợi ý đè nữa */
  vatTouched: boolean;
}

export interface AdjustmentForm {
  lines: Record<number, AdjustmentFormLine>;
  note: string;
}

export const EMPTY_LINE: AdjustmentFormLine = { amount: 0, vatAmount: 0, vatTouched: false };

/** Nháp còn dòng mà hóa đơn gốc không còn (đã đọc lại bảng kê) */
export function hasStaleLines({ draft, lines }: AdjustmentWorkspace): boolean {
  return Boolean(draft?.lines.some((d) => !lines.some((l) => l.lineId === d.lineId)));
}

export function initialForm({ draft, lines, invoice }: AdjustmentWorkspace): AdjustmentForm {
  const values: Record<number, AdjustmentFormLine> = {};
  if (draft) {
    for (const l of draft.lines) {
      if (!lines.some((line) => line.lineId === l.lineId)) continue;
      values[l.lineId] = { amount: l.amount, vatAmount: l.vatAmount, vatTouched: true };
    }
    return { lines: values, note: draft.note ?? '' };
  }
  const missing = lines.filter((l) => l.supported && (l.missingAmount ?? 0) > 0);
  if (missing.length > 0) return { lines: missingLines(missing, invoice.vatAmount), note: '' };
  // Chỉ có một dòng điều chỉnh được thì điền sẵn đúng số trên hóa đơn
  const supported = lines.filter((l) => l.supported);
  if (supported.length === 1) {
    values[supported[0].lineId] = {
      amount: invoice.totalAmount - invoice.vatAmount,
      vatAmount: invoice.vatAmount,
      vatTouched: true,
    };
  }
  return { lines: values, note: '' };
}

/** Điền sẵn phần giảm cho các dòng hàng không giao */
function missingLines(missing: AdjustmentWorkspaceLine[], invoiceVat: number): AdjustmentForm['lines'] {
  const rows = missing.map((line) => {
    const amount = -(line.missingAmount ?? 0);
    return { lineId: line.lineId, amount, vatAmount: missing.length === 1 ? invoiceVat : suggestVat(line, amount), vatTouched: true };
  });
  // Lệch vài đồng do làm tròn thuế thì dồn vào dòng cuối
  const gap = invoiceVat - rows.reduce((sum, row) => sum + row.vatAmount, 0);
  if (Math.abs(gap) < 5) rows[rows.length - 1].vatAmount += gap;
  return Object.fromEntries(rows.map(({ lineId, ...value }) => [lineId, value]));
}

/** Thuế chênh gợi ý theo thuế suất của dòng gốc */
export function suggestVat(line: AdjustmentWorkspaceLine, amount: number): number {
  const rate = line.vatRate ? VAT_RATE_MAP[line.vatRate as VatRate]?.numericRate : undefined;
  if (rate !== undefined) return Math.round((amount * rate) / 100);
  return line.currentAmount ? Math.round((amount * line.currentVatAmount) / line.currentAmount) : 0;
}

export const toInput = (taxInvoiceId: number, form: AdjustmentForm): PurchaseAdjustmentInput => ({
  taxInvoiceId,
  lines: Object.entries(form.lines)
    .filter(([, l]) => l.amount !== 0 || l.vatAmount !== 0)
    .map(([lineId, l]) => ({ lineId: Number(lineId), amount: l.amount, vatAmount: l.vatAmount }))
    .sort((a, b) => a.lineId - b.lineId),
  note: form.note.trim() || null,
});
