'use client';

import { MoneyField } from '@/components/finance/tax-invoice';
import { VAT_RATE_MAP } from '@/config/finance';
import type { AdjustmentWorkspace, VatRate } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import { EMPTY_LINE, suggestVat, type AdjustmentForm, type AdjustmentFormLine } from './adjustment-form';

const GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_10rem_10rem_10rem] md:items-center md:gap-3';

interface Props {
  workspace: AdjustmentWorkspace;
  values: AdjustmentForm['lines'];
  editable: boolean;
  onChange: (lineId: number, next: AdjustmentFormLine) => void;
}

function Totals({ workspace, values }: Pick<Props, 'workspace' | 'values'>) {
  const { invoice } = workspace;
  const taxable = invoice.totalAmount - invoice.vatAmount;
  const rows = Object.values(values);
  const amountLeft = taxable - rows.reduce((sum, l) => sum + l.amount, 0);
  const vatLeft = invoice.vatAmount - rows.reduce((sum, l) => sum + l.vatAmount, 0);
  const matched = amountLeft === 0 && vatLeft === 0;
  return (
    <div className="space-y-1 border-t border-slate-200 bg-slate-50 p-4 text-sm tabular-nums">
      <p className="text-slate-700">
        Phải khớp hóa đơn: tiền {formatCurrency(taxable)}, thuế {formatCurrency(invoice.vatAmount)}
      </p>
      <p aria-live="polite" className={cn('font-semibold', matched ? 'text-emerald-700' : 'text-amber-700')}>
        {matched ? 'Đã khớp.' : `Còn lệch: tiền ${formatCurrency(amountLeft)}, thuế ${formatCurrency(vatLeft)}`}
      </p>
    </div>
  );
}

export function AdjustmentLines({ workspace, values, editable, onChange }: Props) {
  return (
    <section className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className={cn('hidden border-b border-slate-100 px-4 py-2 text-xs font-semibold text-slate-500', GRID)}>
        <span>Tên hàng</span>
        <span className="text-right">Đang ghi</span>
        <span className="text-right">Tiền chênh</span>
        <span className="text-right">Thuế chênh</span>
      </div>
      <ul className="divide-y divide-slate-100">
        {workspace.lines.map((line) => {
          const value = values[line.lineId] ?? EMPTY_LINE;
          const rate = line.vatRate ? (VAT_RATE_MAP[line.vatRate as VatRate]?.label ?? line.vatRate) : null;
          const disabled = !editable || !line.supported;
          return (
            <li key={line.lineId} className={cn('space-y-2 px-4 py-3 md:space-y-0', GRID)}>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{line.itemName}</p>
                <p className="text-xs text-slate-500">
                  {[line.quantity !== null && `${line.quantity.toLocaleString('vi-VN')} ${line.unitText ?? ''}`.trim(), rate && `Thuế ${rate}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {(line.missingAmount ?? 0) > 0 && (
                  <p className="text-xs font-medium tabular-nums text-slate-700">Còn thiếu {formatCurrency(line.missingAmount ?? 0)}</p>
                )}
                {workspace.invoice.adjustmentReason === 'returned_goods' && (line.returnedAmount > 0 || line.returnedVatAmount > 0) && (
                  <p className="text-xs font-medium tabular-nums text-slate-700">
                    Đã trả {formatCurrency(line.returnedAmount)}, thuế {formatCurrency(line.returnedVatAmount)}
                  </p>
                )}
                {!line.supported && <p className="text-xs font-medium text-amber-700">{line.unsupportedMessage}</p>}
              </div>
              <div className="flex justify-between gap-2 text-sm tabular-nums md:block md:text-right">
                <span className="text-slate-500 md:hidden">Đang ghi</span>
                <span>
                  <span className="block font-mono text-slate-900">{formatCurrency(line.currentAmount)}</span>
                  <span className="block text-right font-mono text-xs text-slate-500">thuế {formatCurrency(line.currentVatAmount)}</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 md:contents">
                <div>
                  <span className="text-xs text-slate-500 md:hidden">Tiền chênh</span>
                  <MoneyField
                    signed
                    aria-label={`Tiền chênh của ${line.itemName}`}
                    className="text-right font-mono tabular-nums"
                    disabled={disabled}
                    value={value.amount}
                    onChange={(amount) =>
                      onChange(line.lineId, { ...value, amount, vatAmount: value.vatTouched ? value.vatAmount : suggestVat(line, amount) })
                    }
                  />
                </div>
                <div>
                  <span className="text-xs text-slate-500 md:hidden">Thuế chênh</span>
                  <MoneyField
                    signed
                    aria-label={`Thuế chênh của ${line.itemName}`}
                    className="text-right font-mono tabular-nums"
                    disabled={disabled}
                    value={value.vatAmount}
                    onChange={(vatAmount) => onChange(line.lineId, { ...value, vatAmount, vatTouched: true })}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <Totals workspace={workspace} values={values} />
    </section>
  );
}
