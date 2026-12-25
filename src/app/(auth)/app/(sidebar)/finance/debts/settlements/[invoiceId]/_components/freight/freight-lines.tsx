'use client';

import { X } from 'lucide-react';
import { MoneyField } from '@/components/finance/tax-invoice';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { PurchaseFreightDetailLine, PurchaseFreightShare } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

const GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_7rem_9rem_7rem_11rem_2.75rem] md:items-center md:gap-3';

interface Props {
  lines: PurchaseFreightDetailLine[];
  shares: PurchaseFreightShare[];
  manual: boolean;
  editable: boolean;
  onAmount: (receiptItemId: number, amount: number) => void;
  onRemove: (receiptItemId: number) => void;
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2 text-sm tabular-nums md:block md:text-right">
      <span className="text-slate-500 md:hidden">{label}</span>
      <span className="font-mono text-slate-900">{children}</span>
    </div>
  );
}

export function FreightLines({ lines, shares, manual, editable, onAmount, onRemove }: Props) {
  const shareOf = new Map(shares.map((s) => [s.receiptItemId, s]));
  return (
    <section className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className={cn('hidden border-b border-slate-100 px-4 py-2 text-xs font-semibold text-slate-500', GRID)}>
        <span>Tên hàng</span>
        <span className="text-right">Số lượng</span>
        <span className="text-right">Giá trị phiếu</span>
        <span className="text-right">Khối lượng</span>
        <span className="text-right">Tiền cước</span>
        <span />
      </div>
      <ul className="divide-y divide-slate-100">
        {lines.map((line) => {
          const share = shareOf.get(line.receiptItemId);
          return (
            <li key={line.receiptItemId} className={cn('space-y-2 px-4 py-3 md:space-y-0', GRID)}>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{line.itemName}</p>
                <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{[line.receiptCode, line.itemCode].filter(Boolean).join(' · ')}</p>
              </div>
              <Cell label="Số lượng">{`${line.quantity.toLocaleString('vi-VN')} ${line.unit ? toDisplayUnit(line.unit) : ''}`}</Cell>
              <Cell label="Giá trị phiếu">{formatCurrency(line.receiptAmount)}</Cell>
              <Cell label="Khối lượng">{line.theoreticalKg === null ? '-' : `${line.theoreticalKg.toLocaleString('vi-VN')} kg`}</Cell>
              <div className="text-sm tabular-nums md:text-right">
                <div className={cn('flex justify-between gap-2 md:block', manual && 'mb-1')}>
                  <span className="text-slate-500 md:hidden">Tiền cước</span>
                  {manual ? (
                    <MoneyField
                      aria-label={`Tiền cước của ${line.itemName}`}
                      className="text-right font-mono tabular-nums"
                      disabled={!editable}
                      value={line.amount ?? 0}
                      onChange={(amount) => onAmount(line.receiptItemId, amount)}
                    />
                  ) : (
                    <span className="font-mono font-semibold text-slate-900">{share ? formatCurrency(share.amount) : '-'}</span>
                  )}
                </div>
                {share && share.vatAmount !== 0 && <p className="text-right font-mono text-xs text-slate-500">thuế {formatCurrency(share.vatAmount)}</p>}
              </div>
              <div className="flex justify-end">
                {editable && (
                  <button
                    type="button"
                    aria-label={`Bỏ ${line.itemName} của phiếu ${line.receiptCode}`}
                    onClick={() => onRemove(line.receiptItemId)}
                    className="flex size-11 cursor-pointer items-center justify-center rounded-control text-slate-500 hover:bg-slate-50 hover:text-rose-600 md:size-10"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
