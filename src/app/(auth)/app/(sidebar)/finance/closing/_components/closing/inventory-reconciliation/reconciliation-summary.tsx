'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Tag } from '@/components-remake';
import {
  RECONCILIATION_CAUSE_MAP,
  RECONCILIATION_CAUSE_ORDER,
  RECONCILIATION_GROUP_MAP,
  RECONCILIATION_GROUP_ORDER,
} from '@/config/finance-reconciliation';
import type { InventoryReconciliationSummary, ReconciliationCause } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { LateReceiptsDrawer } from './late-receipts-drawer';

interface Props {
  summary: InventoryReconciliationSummary;
  onPickCause: (cause: ReconciliationCause) => void;
}

const LINK = 'font-semibold text-primary underline underline-offset-2';

export function ReconciliationSummary({ summary, onPickCause }: Props) {
  const [showLate, setShowLate] = useState(false);
  const { differenceCount, lateReceiptCount, unpricedOpeningCount } = summary;
  const causes = [...summary.causes].sort(
    (a, b) =>
      RECONCILIATION_GROUP_ORDER.indexOf(a.group) - RECONCILIATION_GROUP_ORDER.indexOf(b.group) ||
      RECONCILIATION_CAUSE_ORDER.indexOf(a.cause) - RECONCILIATION_CAUSE_ORDER.indexOf(b.cause),
  );
  const figures = [
    { label: 'Giá trị kho', value: summary.cardValue },
    { label: 'Sổ cái', value: summary.ledgerValue },
    { label: differenceCount > 0 ? `Lệch (${differenceCount} dòng)` : 'Lệch', value: summary.difference },
  ];
  const lateLine = lateReceiptCount > 0 && (
    <p className="text-sm text-slate-700">
      {`Nhận hoặc giao trong kỳ, duyệt sau kỳ: ${lateReceiptCount} phiếu, nhập ${formatCurrency(summary.lateImportAmount)}, xuất ${formatCurrency(summary.lateExportAmount)}. `}
      <button type="button" onClick={() => setShowLate(true)} className={cn(LINK, 'min-h-11 cursor-pointer md:min-h-0')}>
        Xem
      </button>
    </p>
  );

  return (
    <div className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {figures.map((f) => (
          <div key={f.label}>
            <dt className="text-xs text-slate-500">{f.label}</dt>
            <dd className="font-mono text-lg font-bold tabular-nums text-slate-900">{formatCurrency(f.value)}</dd>
          </div>
        ))}
      </dl>
      {summary.absoluteDifference !== Math.abs(summary.difference) && (
        <p className="text-xs text-slate-600">
          Cộng dồn các dòng lệch, không bù trừ thừa với thiếu:{' '}
          <span className="font-mono font-semibold tabular-nums">{formatCurrency(summary.absoluteDifference)}</span>
        </p>
      )}
      {summary.accounts.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
          {summary.accounts.map((a) => (
            <li key={a.accountCode} title={a.accountName}>
              TK {a.accountCode}:{' '}
              <span className={cn('font-mono tabular-nums font-semibold', a.balance < 0 ? 'text-red-600' : 'text-slate-900')}>
                {formatCurrency(a.balance)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {differenceCount === 0 ? (
        <p className="rounded-control border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
          Kho và sổ cái khớp nhau
        </p>
      ) : (
        <section className="rounded-control border border-primary/20 bg-primary/5 p-3">
          <h3 className="text-sm font-semibold text-slate-900">Việc cần làm</h3>
          <p className="text-xs text-slate-600">
            Làm lần lượt từ trên xuống. Nhiều dòng thường chung một nguyên nhân, xử lý xong là hết cùng lúc.
          </p>
          <ul className="mt-1 divide-y divide-primary/10">
            {causes.map((c) => (
              <li key={`${c.cause}-${c.group}`} className="py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={RECONCILIATION_GROUP_MAP[c.group].tone}>{RECONCILIATION_GROUP_MAP[c.group].label}</Tag>
                  <button type="button" onClick={() => onPickCause(c.cause)} className={cn(LINK, 'min-h-11 cursor-pointer md:min-h-0')}>
                    {RECONCILIATION_CAUSE_MAP[c.cause].label}
                  </button>
                  <span className="text-slate-600">
                    {c.documentCount > 0 && `${c.documentCount} phiếu, chứng từ · `}
                    <span className="font-mono tabular-nums">{formatCurrency(c.amount)}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {RECONCILIATION_CAUSE_MAP[c.cause].todo}
                  {c.cause === 'receipt_not_posted' && (
                    <>
                      {' '}
                      <Link href="/app/finance/debts" className={LINK}>
                        Mở Hàng chờ
                      </Link>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lateLine}
      {unpricedOpeningCount > 0 && (
        <p className="text-sm text-amber-800">{`${unpricedOpeningCount} vật tư chưa có giá tồn đầu: khai giá ở Kho trước khi khóa kỳ.`}</p>
      )}

      <LateReceiptsDrawer isOpen={showLate} onClose={() => setShowLate(false)} summary={summary} />
    </div>
  );
}
