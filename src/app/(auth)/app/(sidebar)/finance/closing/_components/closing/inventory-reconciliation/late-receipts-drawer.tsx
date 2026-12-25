'use client';

import dayjs from 'dayjs';
import { Drawer, DrawerBody, DrawerHeader, Tag } from '@/components-remake';
import { YEAR_END_ACCRUAL_ENTRIES, YEAR_END_ACCRUAL_NOTE } from '@/config/finance-reconciliation';
import { RECEIPT_REASON_MAP } from '@/config/warehouse';
import type { InventoryReconciliationSummary } from '@/types';
import { formatCurrency } from '@/utils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  summary: InventoryReconciliationSummary;
}

const TITLE = 'Phiếu duyệt sau kỳ';
const day = (value: string) => dayjs(value).format('DD/MM/YYYY');

export function LateReceiptsDrawer({ isOpen, onClose, summary }: Props) {
  const { lateReceipts, lateReceiptCount, isFiscalYearEnd } = summary;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={TITLE}>
      <DrawerHeader compact title={TITLE} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-4">
          <p className="text-sm text-slate-600">
            Các phiếu này không làm lệch đối soát vì kho và sổ cái cùng chưa ghi.
            {lateReceiptCount > lateReceipts.length && ` Đang hiện ${lateReceipts.length}/${lateReceiptCount} phiếu.`}
          </p>
          {isFiscalYearEnd && (
            <section className="rounded-block border border-amber-200 bg-amber-50/50 p-3 text-sm">
              <h3 className="font-semibold text-slate-900">Trích trước cuối năm</h3>
              <ul className="mt-1 space-y-1 text-slate-700">
                {YEAR_END_ACCRUAL_ENTRIES.map((e) => (
                  <li key={e.situation}>
                    {e.situation}: <strong>{e.entry}</strong>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-slate-600">{YEAR_END_ACCRUAL_NOTE}</p>
            </section>
          )}
          <ul className="divide-y divide-slate-100">
            {lateReceipts.map((r) => (
              <li key={r.receiptId} className="space-y-1 py-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono font-bold text-slate-900">{r.receiptCode}</span>
                  <span className="font-mono font-semibold tabular-nums">{formatCurrency(r.totalAmount)}</span>
                </div>
                <p className="text-slate-700 [overflow-wrap:anywhere]">
                  {RECEIPT_REASON_MAP[r.receiptReason] ?? r.receiptReason}
                  {r.supplierName && ` · ${r.supplierName}`}
                </p>
                <p className="text-xs text-slate-500">
                  {r.receivedDate ? `Nhận ngày ${day(r.receivedDate)}` : `Lập ngày ${day(r.createdAt)}`}
                  {r.approvedAt ? ` · duyệt ngày ${day(r.approvedAt)}` : ' · chưa duyệt, số tạm tính'}
                </p>
                {r.supplierHasInTransitInvoice && <Tag tone="amber">Nhà cung cấp có hóa đơn đang treo 151</Tag>}
              </li>
            ))}
          </ul>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
