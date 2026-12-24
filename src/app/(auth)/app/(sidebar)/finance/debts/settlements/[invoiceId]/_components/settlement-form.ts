import type {
  SettlementAllocationInput,
  SettlementInput,
  SettlementInvoiceLine,
  SettlementPreview,
  SettlementCandidate,
  SettlementWorkspace,
} from '@/types';
import { formatCurrency } from '@/utils';

export type SettlementForm = Omit<SettlementInput, 'taxInvoiceId' | 'note'> & { note: string };

export function initialForm({ draft, pendingMode, suggestedAllocations }: SettlementWorkspace): SettlementForm {
  if (draft) {
    return {
      shortageMode: draft.shortageMode,
      costDeductible: draft.costDeductible,
      vatCostDeductible: draft.vatCostDeductible,
      note: draft.note ?? '',
      allocations: draft.allocations,
    };
  }
  return {
    shortageMode: pendingMode,
    costDeductible: true,
    vatCostDeductible: true,
    note: '',
    allocations: suggestedAllocations,
  };
}

/** Dòng hóa đơn có tiền đơn kính sửa tay còn trống hoặc vượt số còn lại */
export function invalidGlassLines(allocations: SettlementAllocationInput[], lines: SettlementInvoiceLine[]) {
  return new Set(
    lines
      .filter((line) => {
        const glass = allocations.filter((a) => a.taxInvoiceLineId === line.id && a.glassOrderId !== null);
        if (!glass.some((a) => a.invoiceAmount !== null)) return false;
        return glass.some((a) => !a.invoiceAmount) || sum(glass, (a) => a.invoiceAmount ?? 0) > line.remainingBaseAmount;
      })
      .map((line) => line.id),
  );
}

/** Không gửi số đang nhập sai: xem trước tạm chia tự động cho dòng đó */
export const sanitize = (input: SettlementInput, invalid: Set<number>): SettlementInput =>
  invalid.size === 0
    ? input
    : { ...input, allocations: input.allocations.map((a) => (invalid.has(a.taxInvoiceLineId) ? { ...a, invoiceAmount: null } : a)) };

export const toInput = (taxInvoiceId: number, form: SettlementForm): SettlementInput => ({
  ...form,
  taxInvoiceId,
  note: form.note.trim() || null,
});

/** Khóa của một nguồn: dòng phiếu nhập hoặc nguyên đơn đặt kính */
export const sourceKey = (s: Pick<SettlementAllocationInput, 'receiptItemId' | 'glassOrderId'>) =>
  s.glassOrderId !== null ? `g${s.glassOrderId}` : `r${s.receiptItemId}`;

export interface LineView {
  line: SettlementInvoiceLine;
  /** Dòng nhập kho còn phần chưa đối chiếu */
  needsMatching: boolean;
  needsMapping: boolean;
  matched: boolean;
  /** "Đã ghép x/y" khi dòng mới ghép được một phần */
  progress: string | null;
  /** Phần còn thiếu theo số lượng; null với dòng khớp theo tiền */
  missingQuantity: number | null;
  receiptQuantity: number;
  /** Tiền đơn kính đã ghép vào dòng; null khi dòng không ghép đơn kính */
  glassAmount: number | null;
  unit: string | null;
  variance: number;
  overTolerance: boolean;
  sources: SettlementCandidate[];
}

const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0);
const num = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 3 });
const round6 = (value: number) => Math.round(value * 1e6) / 1e6;

export function buildLineViews(
  lines: SettlementInvoiceLine[],
  allocations: SettlementAllocationInput[],
  candidates: SettlementCandidate[],
  preview: SettlementPreview | undefined,
): LineView[] {
  const byKey = new Map(candidates.map((c) => [sourceKey(c), c]));
  return lines.map((line) => {
    const mine = allocations.filter((a) => a.taxInvoiceLineId === line.id);
    const amounts = preview?.allocations.filter((a) => a.taxInvoiceLineId === line.id) ?? [];
    const needsMatching = line.disposition === 'stock' && (line.remainingAmount > 0 || (line.remainingQuantity ?? 0) > 0);
    // Dòng ghép đơn kính luôn khớp theo tiền, không cần ghép vật tư kho
    const glass = mine.filter((a) => a.glassOrderId !== null);
    const byQuantity = glass.length === 0 && !line.matchByAmount && line.remainingQuantity !== null;
    const missingQuantity = byQuantity ? Math.max(0, round6((line.remainingQuantity ?? 0) - sum(amounts, (a) => a.invoiceQuantity))) : null;
    const matched = mine.length > 0 && (byQuantity ? missingQuantity === 0 : sum(amounts, (a) => a.invoiceAmount + a.vatCostAmount) >= line.remainingAmount - 1);
    const matchedQuantity = sum(amounts, (a) => a.invoiceQuantity);
    const matchedAmount = sum(amounts, (a) => a.invoiceAmount + a.vatCostAmount);
    let progress: string | null = null;
    if (needsMatching && !matched) {
      if (byQuantity && matchedQuantity > 0) {
        progress = `Đã ghép ${num(matchedQuantity)}/${num(line.remainingQuantity ?? 0)} ${line.unitText ?? ''}`.trim();
      } else if (!byQuantity && matchedAmount > 0) {
        progress = `Đã ghép ${formatCurrency(matchedAmount)}/${formatCurrency(line.remainingAmount)}`;
      }
    }
    const sources = mine.flatMap((a) => byKey.get(sourceKey(a)) ?? []);
    return {
      line,
      needsMatching,
      needsMapping: needsMatching && !line.matchByAmount && line.warehouseItemId === null && glass.length === 0,
      matched,
      progress,
      missingQuantity,
      receiptQuantity: round6(sum(mine, (a) => a.receiptQuantity ?? 0)),
      glassAmount: glass.length > 0 ? sum(amounts.filter((a) => a.glassOrderId !== null), (a) => a.invoiceAmount) : null,
      unit: sources.find((s) => s.receiptItemId !== null)?.unit ?? null,
      variance: sum(amounts, (a) => a.varianceAmount),
      overTolerance: amounts.some((a) => a.overTolerance),
      sources,
    };
  });
}
