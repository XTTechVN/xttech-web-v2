'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { RotateCcw } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { useFinanceShell } from '@/components/finance/shell';
import { FREIGHT_METHOD_MAP, SETTLEMENT_ROUND_STATUS_MAP } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import type { PurchaseFreight } from '@/types';
import { formatCurrency } from '@/utils';
import { FreightVoidDrawer } from './freight-void-drawer';

const at = (value: string | null) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '');

function VoucherButton({ id, no, label }: { id: number | null; no: string | null; label: string }) {
  const { openVoucherDetail } = useFinanceShell();
  if (!id) return null;
  return (
    <button type="button" onClick={() => openVoucherDetail(id)} className="min-h-11 cursor-pointer text-left text-xs text-primary underline md:min-h-0">
      {label} <span className="font-mono font-semibold">{no}</span>
    </button>
  );
}

export function FreightHistory({ history }: { history: PurchaseFreight[] }) {
  const { can } = useCan();
  const [voiding, setVoiding] = useState<PurchaseFreight | null>(null);
  const rows = history.filter((r) => r.status !== 'draft');
  if (rows.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-slate-900">Lịch sử ghi cước</h2>
      <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80 bg-white">
        {rows.map((r) => {
          const meta = SETTLEMENT_ROUND_STATUS_MAP[r.status];
          return (
            <li key={r.id} className="flex flex-col gap-1 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={meta.tone}>{meta.label}</Tag>
                  <span className="text-xs text-slate-500">{[r.postedByName, at(r.postedAt)].filter(Boolean).join(' · ')}</span>
                </div>
                {r.status === 'posted' && r._can?.unpost && can('finance_voucher:unpost') && (
                  <Button variant="outline" icon={<RotateCcw size={16} />} onClick={() => setVoiding(r)}>
                    Hủy ghi
                  </Button>
                )}
              </div>
              <p className="tabular-nums text-slate-700">
                {`${FREIGHT_METHOD_MAP[r.method]} · `}Tiền cước {formatCurrency(r.amount)} · Thuế {formatCurrency(r.vatAmount)}
              </p>
              {r.receiptCodes.length > 0 && <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">Phiếu: {r.receiptCodes.join(', ')}</p>}
              {r.note && <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">{r.note}</p>}
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <VoucherButton id={r.invoiceVoucherId} no={r.invoiceVoucherNo} label="Chứng từ thuế" />
                <VoucherButton id={r.goodsVoucherId} no={r.goodsVoucherNo} label="Chứng từ hàng" />
                <VoucherButton id={r.reversalVoucherId} no={r.reversalVoucherNo} label="Chứng từ đảo" />
              </div>
              {r.status === 'voided' && (
                <p className="text-xs text-slate-500">{`Hủy: ${[r.voidedByName, at(r.voidedAt), r.voidReason].filter(Boolean).join(' · ')}`}</p>
              )}
            </li>
          );
        })}
      </ul>
      <FreightVoidDrawer record={voiding} onClose={() => setVoiding(null)} />
    </section>
  );
}
