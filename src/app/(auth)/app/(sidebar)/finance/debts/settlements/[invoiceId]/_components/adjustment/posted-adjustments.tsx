'use client';

import dayjs from 'dayjs';
import { ChevronRight } from 'lucide-react';
import { ADJUSTMENT_REASON_MAP } from '@/config/finance-settlement';
import type { PurchaseAdjustment } from '@/types';
import { formatCurrency } from '@/utils';

/** Trên trang hóa đơn gốc: các hóa đơn điều chỉnh đã ghi sổ */
export function PostedAdjustments({ adjustments, onOpen }: { adjustments: PurchaseAdjustment[]; onOpen: (invoiceId: number) => void }) {
  const posted = adjustments.filter((a) => a.status === 'posted');
  if (posted.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-slate-900">Hóa đơn điều chỉnh đã ghi</h2>
      <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80 bg-white">
        {posted.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onOpen(a.taxInvoiceId)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 p-4 text-left text-sm hover:bg-slate-50"
            >
              <span className="min-w-0">
                <span className="block font-mono font-bold text-slate-900">{`${a.invoiceSeries}-${a.invoiceNumber}`}</span>
                <span className="block text-xs text-slate-500">
                  {[dayjs(a.invoiceDate).format('DD/MM/YYYY'), a.reason && ADJUSTMENT_REASON_MAP[a.reason]].filter(Boolean).join(' · ')}
                </span>
                <span className="block text-xs tabular-nums text-slate-700">
                  Tiền chênh {formatCurrency(a.amount)} · Thuế chênh {formatCurrency(a.vatAmount)}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-slate-400" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
