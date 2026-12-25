import type { PurchaseFreightDetail, PurchaseFreightDetailLine, PurchaseFreightInput, FreightMethod } from '@/types';

export const MAX_FREIGHT_LINES = 200;

export interface FreightForm {
  method: FreightMethod;
  costDeductible: boolean;
  note: string;
  lines: PurchaseFreightDetailLine[];
}

export const initialForm = (draft: PurchaseFreightDetail | null): FreightForm =>
  draft
    ? { method: draft.method, costDeductible: draft.costDeductible, note: draft.note ?? '', lines: draft.lines }
    : { method: 'value', costDeductible: true, note: '', lines: [] };

export const manualTotal = (form: FreightForm) => form.lines.reduce((sum, l) => sum + (l.amount ?? 0), 0);

export const toInput = (taxInvoiceId: number, form: FreightForm): PurchaseFreightInput => ({
  taxInvoiceId,
  method: form.method,
  costDeductible: form.costDeductible,
  note: form.note.trim() || null,
  lines: form.lines
    .map((l) => ({ receiptItemId: l.receiptItemId, amount: form.method === 'manual' ? (l.amount ?? 0) : null }))
    .sort((a, b) => a.receiptItemId - b.receiptItemId),
});
