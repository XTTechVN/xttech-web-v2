'use client';

import React from 'react';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { OVERHEAD_BASE_LABEL_MAP } from '@/config/finance-overhead';
import type { OverheadAllocationProjectShare } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import type { OverheadBaseKind } from '@/utils/finance';
import { formatPlainNumber } from './overhead-adjustments';
import { OverheadShareCards } from './overhead-share-cards';
import { OverheadShareNote } from './overhead-share-note';

export interface OverheadShareTableProps {
  shares: OverheadAllocationProjectShare[];
  month: number;
  year: number;
  baseKind: OverheadBaseKind;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Mã, Tên (phần còn lại), Cơ sở, Tỷ trọng, Được trừ, Loại trừ (B4), Tổng, Điều chỉnh
const COLS = ['w-[10%]', '', 'w-[12%]', 'w-[8%]', 'w-[12%]', 'w-[12%]', 'w-[12%]', 'w-[16%]'];

/** Phân bổ theo công trình: bảng từ 1024px, thẻ ở màn nhỏ */
export function OverheadShareTable({ shares, month, year, baseKind }: OverheadShareTableProps) {
  const hasShares = shares.length > 0;
  const manual = baseKind === 'manual';
  return (
    <>
      {hasShares && <OverheadShareCards shares={shares} baseKind={baseKind} />}
      <LedgerTable
        caption="Phân bổ chi phí chung theo công trình"
        cols={COLS}
        className={hasShares ? 'hidden lg:block' : undefined}
        tableClassName="min-w-[72rem]"
      >
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã công trình</th>
            <th className={LEDGER_CLASS.th}>Tên công trình</th>
            <th className={NUM_TH}>{OVERHEAD_BASE_LABEL_MAP[baseKind].column}</th>
            <th className={NUM_TH}>Tỷ trọng</th>
            <th className={NUM_TH}>Phân bổ Được trừ</th>
            <th className={NUM_TH}>Phân bổ Loại trừ (B4)</th>
            <th className={NUM_TH}>Tổng phân bổ</th>
            <th className={LEDGER_CLASS.th}>Điều chỉnh</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {!hasShares ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-slate-400">
                Không có công trình phát sinh cơ sở phân bổ trong kỳ {month}/{year}.
              </td>
            </tr>
          ) : (
            shares.map((s) => (
              <tr key={s.projectId} className={LEDGER_CLASS.row}>
                <td className={cn(LEDGER_CLASS.td, 'font-mono font-bold text-slate-900')}>{s.projectCode}</td>
                <td className={cn(LEDGER_CLASS.td, 'min-w-44 font-medium text-slate-800')}>{s.projectName}</td>
                <td className={NUM_TD}>{manual ? formatPlainNumber(s.baseAmount) : formatCurrency(s.baseAmount)}</td>
                <td className={cn(NUM_TD, 'font-semibold')}>{s.ratioPercent}%</td>
                <td className={cn(NUM_TD, 'font-semibold text-emerald-700')}>{formatCurrency(s.allocatedDeductible)}</td>
                <td className={cn(NUM_TD, 'font-semibold text-amber-700')}>{formatCurrency(s.allocatedNonDeductible)}</td>
                <td className={cn(NUM_TD, 'font-bold text-primary')}>
                  {formatCurrency(s.allocatedDeductible + s.allocatedNonDeductible)}
                </td>
                <td className={LEDGER_CLASS.td}>
                  <OverheadShareNote share={s} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </LedgerTable>
    </>
  );
}
