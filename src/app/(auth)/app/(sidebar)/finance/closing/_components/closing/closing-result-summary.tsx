'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Alert } from '@/components';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { ClosingResidualAccount, ClosingResultSummary as ClosingSummaryData } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { CLOSING_SUMMARY_ROWS } from './closing.constants';

interface ClosingResultSummaryProps {
  summary: ClosingSummaryData;
  residualAccounts: ClosingResidualAccount[];
  periodLabel: string;
}

const COLS = ['w-14', '', 'w-[30%]'];
const NUM = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);

/** Kết quả kinh doanh rút gọn (kiểu B02) và các TK loại 5-9 còn số dư sau kết chuyển */
export function ClosingResultSummary({ summary, residualAccounts, periodLabel }: ClosingResultSummaryProps) {
  return (
    <section className="space-y-3" aria-label="Kết quả kinh doanh sau kết chuyển">
      <h3 className="font-heading text-sm font-semibold text-slate-800">
        Kết quả kinh doanh {periodLabel} (rút gọn theo B02)
      </h3>
      <LedgerTable caption={`Kết quả kinh doanh ${periodLabel}`} cols={COLS}>
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Mã số</th>
            <th className={LEDGER_CLASS.th}>Chỉ tiêu</th>
            <th className={cn(LEDGER_CLASS.th, LEDGER_CLASS.num)}>Số tiền</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {CLOSING_SUMMARY_ROWS.map((row) => {
            const value = summary[row.key];
            return (
              <tr key={row.key} className={cn(LEDGER_CLASS.row, row.strong && 'bg-primary/5')}>
                <td className={cn(LEDGER_CLASS.td, 'font-mono tabular-nums text-slate-500')}>{row.code}</td>
                <td className={cn(LEDGER_CLASS.td, row.strong ? 'font-semibold text-slate-900' : 'pl-6')}>
                  {row.label}
                </td>
                <td
                  className={cn(
                    NUM,
                    row.strong && 'font-bold text-slate-900',
                    row.strong && value < 0 && 'text-rose-700',
                  )}
                >
                  {row.sign === -1 && value !== 0 ? `(${formatCurrency(value)})` : formatCurrency(value)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </LedgerTable>

      {residualAccounts.length === 0 ? (
        <p className="flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <CheckCircle2 size={16} className="shrink-0" />
          Các TK loại 5-9 về 0 sau kết chuyển.
        </p>
      ) : (
        <Alert variant="warning" title="Còn tài khoản loại 5-9 có số dư sau kết chuyển">
          <ul className="mt-1 space-y-1">
            {residualAccounts.map((acc) => (
              <li key={acc.accountId} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">
                  <span className="font-mono font-bold">{acc.accountCode}</span> {acc.accountName}
                </span>
                <span className="shrink-0 font-mono tabular-nums">{formatCurrency(acc.balance)}</span>
              </li>
            ))}
          </ul>
        </Alert>
      )}
    </section>
  );
}
