'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, TAX_DEDUCTIBLE_BADGE_MAP } from '@/config/finance';
import type { OverheadPoolAccountLine } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

export interface OverheadPoolTableProps {
  lines: OverheadPoolAccountLine[];
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Tài khoản, Nhóm thuế, Tổng gộp, Đã phân bổ, Còn lại
const COLS = ['', 'w-[18%]', 'w-[16%]', 'w-[16%]', 'w-[16%]'];

function sumBy(lines: OverheadPoolAccountLine[], pick: (l: OverheadPoolAccountLine) => number): number {
  return lines.reduce((sum, l) => sum + pick(l), 0);
}

function GroupTag({ isTaxDeductible }: { isTaxDeductible: boolean }) {
  const meta = TAX_DEDUCTIBLE_BADGE_MAP[isTaxDeductible ? 'true' : 'false'];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

function AmountCell({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={cn('mt-0.5 font-mono text-sm tabular-nums text-slate-800 [overflow-wrap:anywhere]', strong && 'font-bold text-primary')}>
        {formatCurrency(value)}
      </dd>
    </div>
  );
}

/** Pool chi phí chung gom theo tài khoản và nhóm thuế: bảng từ 1024px, thẻ ở màn nhỏ */
export function OverheadPoolTable({ lines }: OverheadPoolTableProps) {
  const totals = {
    gross: sumBy(lines, (l) => l.grossAmount),
    allocated: sumBy(lines, (l) => l.alreadyAllocated),
    remaining: sumBy(lines, (l) => l.remaining),
  };

  return (
    <section className="space-y-2" aria-label="Pool chi phí chung theo tài khoản">
      <h3 className="font-heading text-sm font-semibold text-slate-800">Pool chi phí chung theo tài khoản</h3>

      <LedgerTable caption="Pool chi phí chung theo tài khoản" cols={COLS} className="hidden lg:block" tableClassName="min-w-[44rem]">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Tài khoản</th>
            <th className={LEDGER_CLASS.th}>Nhóm thuế</th>
            <th className={NUM_TH}>Tổng gộp</th>
            <th className={NUM_TH}>Đã phân bổ</th>
            <th className={NUM_TH}>Còn lại</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {lines.map((l) => (
            <tr key={`${l.accountId}-${l.isTaxDeductible}`} className={LEDGER_CLASS.row}>
              <td className={cn(LEDGER_CLASS.td, 'text-slate-800')}>
                <span className="font-mono font-bold text-slate-900">{l.accountCode}</span>
                <span className="ml-2 font-medium">{l.accountName}</span>
              </td>
              <td className={LEDGER_CLASS.td}>
                <GroupTag isTaxDeductible={l.isTaxDeductible} />
              </td>
              <td className={NUM_TD}>{formatCurrency(l.grossAmount)}</td>
              <td className={NUM_TD}>{formatCurrency(l.alreadyAllocated)}</td>
              <td className={cn(NUM_TD, 'font-semibold text-primary')}>{formatCurrency(l.remaining)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className={LEDGER_CLASS.foot}>
          <tr>
            <td className={LEDGER_CLASS.td} colSpan={2}>
              Tổng cộng
            </td>
            <td className={NUM_TD}>{formatCurrency(totals.gross)}</td>
            <td className={NUM_TD}>{formatCurrency(totals.allocated)}</td>
            <td className={NUM_TD}>{formatCurrency(totals.remaining)}</td>
          </tr>
        </tfoot>
      </LedgerTable>

      <ul className="space-y-2 lg:hidden">
        {lines.map((l) => (
          <li key={`${l.accountId}-${l.isTaxDeductible}`} className="rounded-block border border-slate-200/80 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 text-sm text-slate-800 [overflow-wrap:anywhere]">
                <span className="font-mono font-bold text-slate-900">{l.accountCode}</span>
                <span className="ml-2 font-medium">{l.accountName}</span>
              </p>
              <GroupTag isTaxDeductible={l.isTaxDeductible} />
            </div>
            <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <AmountCell label="Tổng gộp" value={l.grossAmount} />
              <AmountCell label="Đã phân bổ" value={l.alreadyAllocated} />
              <AmountCell label="Còn lại" value={l.remaining} strong />
            </dl>
          </li>
        ))}
        <li className="rounded-block border border-primary/20 bg-primary/5 p-3">
          <p className="text-sm font-semibold text-primary">Tổng cộng</p>
          <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <AmountCell label="Tổng gộp" value={totals.gross} />
            <AmountCell label="Đã phân bổ" value={totals.allocated} />
            <AmountCell label="Còn lại" value={totals.remaining} strong />
          </dl>
        </li>
      </ul>
    </section>
  );
}
