'use client';

import { useState } from 'react';
import dayjs from 'dayjs';
import { RotateCcw } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Tag } from '@/components-remake';
import { useFinanceShell } from '@/components/finance/shell';
import { RELEASE_TAX_GUIDE, SETTLEMENT_ROUND_STATUS_MAP, SHORTAGE_MODE_MAP } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import type { PurchaseSettlement } from '@/types';
import { formatCurrency } from '@/utils';
import { ReleaseTaxDrawer } from './release-tax-drawer';
import { VoidSettlementDrawer } from './void-settlement-drawer';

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

export function SettlementHistory({ history }: { history: PurchaseSettlement[] }) {
  const { can } = useCan();
  const [voiding, setVoiding] = useState<PurchaseSettlement | null>(null);
  const [releasing, setReleasing] = useState<PurchaseSettlement | null>(null);
  const canRelease = can('finance_voucher:unpost');
  const keptTax = history.some((r) => r.status === 'voided' && r.taxVoucherKept);
  // Lịch sử xếp mới nhất trước; vòng đối chiếu lại dùng chung chứng từ thuế nên không có số riêng
  const keptVoucherNo = history.find((r) => r.invoiceVoucherNo)?.invoiceVoucherNo ?? null;
  if (history.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-slate-900">Lịch sử đối chiếu</h2>
      {keptTax && (
        <Alert variant="warning">
          {canRelease ? RELEASE_TAX_GUIDE : 'Thuế GTGT của hóa đơn vẫn còn trên sổ. Chỉ có thể đối chiếu lại; nếu hóa đơn sai, liên hệ kế toán trưởng.'}
        </Alert>
      )}
      <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80 bg-white">
        {history.map((r) => {
          const meta = SETTLEMENT_ROUND_STATUS_MAP[r.status];
          return (
            <li key={r.id} className="flex flex-col gap-1 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={meta.tone}>{meta.label}</Tag>
                  <span className="text-xs text-slate-500">
                    {[r.postedByName, at(r.postedAt)].filter(Boolean).join(' · ')}
                  </span>
                </div>
                {r.status === 'posted' && r._can?.unpost && can('finance_voucher:unpost') && (
                  <Button variant="outline" icon={<RotateCcw size={16} />} onClick={() => setVoiding(r)}>
                    Hủy đối chiếu
                  </Button>
                )}
                {r.status === 'voided' && r.taxVoucherKept && canRelease && (
                  <Button variant="outline" onClick={() => setReleasing(r)}>
                    Gỡ chứng từ thuế
                  </Button>
                )}
              </div>
              <p className="tabular-nums text-slate-700">
                Tiền lệch {formatCurrency(r.varianceAmount)}
                {r.isCurrentRound && r.pendingAmount > 0 && ` · Còn chờ hàng ${formatCurrency(r.pendingAmount)}`}
                {r.shortageMode && ` · ${SHORTAGE_MODE_MAP[r.shortageMode]}`}
              </p>
              {r.note && <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">{r.note}</p>}
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <VoucherButton id={r.invoiceVoucherId} no={r.invoiceVoucherNo} label="Chứng từ hóa đơn" />
                <VoucherButton id={r.goodsVoucherId} no={r.goodsVoucherNo} label="Chứng từ hàng" />
                <VoucherButton id={r.reversalVoucherId} no={r.reversalVoucherNo} label="Chứng từ đảo" />
              </div>
              {r.status === 'voided' && (
                <p className="text-xs text-slate-500">
                  {`Hủy: ${[r.voidedByName, at(r.voidedAt), r.voidReason].filter(Boolean).join(' · ')}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <VoidSettlementDrawer round={voiding} onClose={() => setVoiding(null)} />
      <ReleaseTaxDrawer round={releasing} voucherNo={keptVoucherNo} onClose={() => setReleasing(null)} />
    </section>
  );
}
