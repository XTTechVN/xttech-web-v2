'use client';

import { CurrencyInput } from '@/components';
import { Button } from '@/components-remake';
import { SPLIT_BASIS_MAP } from '@/config/finance-settlement';
import type { SettlementAllocationInput, SettlementPreview } from '@/types';
import { formatCurrency } from '@/utils';
import type { LineView } from './settlement-form';

interface Props {
  views: LineView[];
  allocations: SettlementAllocationInput[];
  preview: SettlementPreview | undefined;
  editable: boolean;
  onReplace: (lineId: number, next: SettlementAllocationInput[]) => void;
}

/** Tiền trước thuế của từng đơn kính theo dòng hóa đơn: chia tự động hoặc sửa tay cả dòng */
export function SettlementGlassAmounts({ views, allocations, preview, editable, onReplace }: Props) {
  const rows = views.filter((v) => v.glassAmount !== null);
  if (rows.length === 0) return null;

  const computed = (lineId: number, orderId: number | null) =>
    preview?.allocations.find((a) => a.taxInvoiceLineId === lineId && a.glassOrderId === orderId);
  const isManual = (lineId: number | null) => allocations.some((a) => a.taxInvoiceLineId === lineId && a.glassOrderId !== null && a.invoiceAmount !== null);
  /** Số đang hiện của một đơn: số sửa tay hoặc số máy chủ chia */
  const shown = (a: SettlementAllocationInput) =>
    (isManual(a.taxInvoiceLineId) ? a.invoiceAmount : computed(a.taxInvoiceLineId, a.glassOrderId)?.invoiceAmount) ?? 0;
  // Đơn giá tính trên tổng tiền của đơn ở mọi dòng hóa đơn
  const unitPrice = (orderId: number, areaM2: number | null) => {
    const total = allocations.filter((a) => a.glassOrderId === orderId).reduce((sum, a) => sum + shown(a), 0);
    return areaM2 && total ? `${formatCurrency(Math.round(total / areaM2))}/m²` : '-';
  };

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-slate-900">Tiền đơn kính</h2>
      {rows.map(({ line, sources }) => {
        const mine = allocations.filter((a) => a.taxInvoiceLineId === line.id);
        const glass = mine.filter((a) => a.glassOrderId !== null);
        const manual = isManual(line.id);
        const total = glass.reduce((sum, a) => sum + shown(a), 0);
        const over = manual && total > line.remainingBaseAmount;
        const basis = glass.map((a) => computed(line.id, a.glassOrderId)?.splitBasis).find(Boolean);
        // Sửa một ô thì các đơn còn lại giữ số đang hiện, cả dòng chuyển sang sửa tay
        const edit = (orderId: number | null, value: number) =>
          onReplace(
            line.id,
            mine.map((a) => (a.glassOrderId === null ? a : { ...a, invoiceAmount: a.glassOrderId === orderId ? value : shown(a) })),
          );
        return (
          <div key={line.id} className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="text-sm font-semibold text-slate-900">{line.itemName}</p>
                <p className="text-xs text-slate-500">
                  {manual ? 'Đã sửa tay' : `Chia tự động${basis && basis !== 'manual' ? ` ${SPLIT_BASIS_MAP[basis]}` : ''}`}
                  {` · Còn lại ${formatCurrency(Math.max(0, line.remainingBaseAmount - total))}`}
                </p>
              </div>
              {manual && editable && (
                <Button variant="outline" onClick={() => onReplace(line.id, mine.map((a) => ({ ...a, invoiceAmount: null })))}>
                  Chia lại tự động
                </Button>
              )}
            </div>
            <ul className="divide-y divide-slate-100">
              {glass.map((a) => {
                const id = a.glassOrderId as number;
                const order = sources.find((s) => s.glassOrderId === id);
                const area = computed(line.id, id)?.areaM2 ?? order?.areaM2 ?? null;
                const value = shown(a);
                const error = !manual ? undefined : value <= 0 ? 'Nhập tiền lớn hơn 0' : over ? `Tổng vượt số còn lại ${formatCurrency(line.remainingBaseAmount)}` : undefined;
                return (
                  <li key={id} className="flex flex-col gap-2 py-2 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="font-mono text-sm font-semibold text-slate-900">{order?.sourceCode ?? `#${id}`}</p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {[order?.projectName, area ? `${area.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} m²` : null].filter(Boolean).join(' · ')}
                        {` · Đơn giá ${unitPrice(id, area)}`}
                      </p>
                    </div>
                    <div className="md:w-56">
                      <CurrencyInput
                        aria-label={`Tiền trước thuế ${order?.sourceCode ?? id}, dòng ${line.lineNo}`}
                        label="Tiền trước thuế"
                        value={value > 0 ? value : ''}
                        disabled={!editable}
                        error={error}
                        onChange={(next) => edit(id, next)}
                        fullWidth
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
