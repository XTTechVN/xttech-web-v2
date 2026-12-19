'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import {
  CLOSING_STEP_MAP,
  FINANCE_BADGE_TONE_MAP,
  VOUCHER_TYPE_MAP,
  getTaxDeductibleBadge,
} from '@/config/finance';
import type { ClosingEntry, ClosingStep } from '@/types';
import { cn, formatCurrency } from '@/utils';

interface ClosingStepsPanelProps {
  steps: ClosingStep[];
}

// Nợ TK, Có TK, Công trình, Được trừ thuế, Số tiền
const COLS = ['w-[24%]', 'w-[24%]', '', 'w-[13%]', 'w-[15%]'];
const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);

function AccountCell({ code, name }: { code: string; name: string }) {
  return (
    <div className="min-w-0">
      <span className="font-mono font-bold text-slate-900">{code}</span>
      <span className="block truncate text-xs text-slate-500" title={name}>
        {name}
      </span>
    </div>
  );
}

function projectLabel(entry: ClosingEntry): string {
  if (entry.projectId === null) return '—';
  return [entry.projectCode, entry.projectName].filter(Boolean).join(' · ') || `#${entry.projectId}`;
}

function TaxTag({ deductible }: { deductible: boolean }) {
  const badge = getTaxDeductibleBadge(deductible);
  return <Tag tone={FINANCE_BADGE_TONE_MAP[badge.variant]}>{badge.shortLabel || badge.label}</Tag>;
}

function entryKey(entry: ClosingEntry, idx: number): string {
  return `${entry.debitAccountId}-${entry.creditAccountId}-${entry.projectId ?? 'none'}-${entry.isTaxDeductible ? 'd' : 'n'}-${idx}`;
}

function StepEntries({ step }: { step: ClosingStep }) {
  const meta = CLOSING_STEP_MAP[step.stepCode];
  if (step.entries.length === 0) {
    return <p className="px-4 pb-4 text-sm text-slate-500">Không có số dư cần kết chuyển ở bước này.</p>;
  }
  return (
    <>
      <LedgerTable caption={meta.label} cols={COLS} className="mx-4 mb-4 hidden lg:block">
        <thead className={LEDGER_CLASS.head}>
          <tr>
            <th className={LEDGER_CLASS.th}>Nợ TK</th>
            <th className={LEDGER_CLASS.th}>Có TK</th>
            <th className={LEDGER_CLASS.th}>Công trình</th>
            <th className={cn(LEDGER_CLASS.th, 'text-center')}>Được trừ thuế</th>
            <th className={NUM_TH}>Số tiền</th>
          </tr>
        </thead>
        <tbody className={LEDGER_CLASS.body}>
          {step.entries.map((entry, idx) => (
            <tr key={entryKey(entry, idx)} className={LEDGER_CLASS.row}>
              <td className={LEDGER_CLASS.td}>
                <AccountCell code={entry.debitAccountCode} name={entry.debitAccountName} />
              </td>
              <td className={LEDGER_CLASS.td}>
                <AccountCell code={entry.creditAccountCode} name={entry.creditAccountName} />
              </td>
              <td className={cn(LEDGER_CLASS.td, 'truncate')} title={projectLabel(entry)}>
                {projectLabel(entry)}
              </td>
              <td className={cn(LEDGER_CLASS.td, 'text-center')}>
                <TaxTag deductible={entry.isTaxDeductible} />
              </td>
              <td className={cn(NUM_TD, 'font-semibold text-slate-900')}>{formatCurrency(entry.amount)}</td>
            </tr>
          ))}
        </tbody>
      </LedgerTable>

      <ul className="space-y-2 px-4 pb-4 lg:hidden">
        {step.entries.map((entry, idx) => (
          <li key={entryKey(entry, idx)} className="space-y-2 rounded-control border border-slate-200/80 p-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-xs text-slate-500">Nợ TK</p>
                <AccountCell code={entry.debitAccountCode} name={entry.debitAccountName} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Có TK</p>
                <AccountCell code={entry.creditAccountCode} name={entry.creditAccountName} />
              </div>
            </div>
            <p className="text-xs text-slate-600">Công trình: {projectLabel(entry)}</p>
            <div className="flex items-center justify-between gap-2">
              <TaxTag deductible={entry.isTaxDeductible} />
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatCurrency(entry.amount)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Bút toán kết chuyển theo từng bước, mỗi bước là một chứng từ */
export function ClosingStepsPanel({ steps }: ClosingStepsPanelProps) {
  const ordered = [...steps].sort((a, b) => a.order - b.order);

  return (
    <section className="space-y-3" aria-label="Các bước kết chuyển">
      <h3 className="font-heading text-sm font-semibold text-slate-800">Bút toán kết chuyển theo bước</h3>
      {ordered.map((step) => {
        const meta = CLOSING_STEP_MAP[step.stepCode];
        if (!step.isApplicable) {
          return (
            <div
              key={step.stepCode}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-block border border-slate-200/80 bg-slate-50 px-4 py-2.5 text-sm text-slate-500"
            >
              <span className="font-mono tabular-nums">{step.order}.</span>
              <span className="font-medium">{meta.label}</span>
              <span className="text-xs">— {step.skipReason || 'Không áp dụng cho kỳ này'}</span>
            </div>
          );
        }
        const voucherMeta = VOUCHER_TYPE_MAP[step.voucherType];
        return (
          <div key={step.stepCode} className="rounded-block border border-slate-200/80 bg-white">
            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-0.5">
                <p className="font-heading text-sm font-semibold text-slate-900">
                  <span className="mr-1.5 font-mono tabular-nums text-primary">{step.order}.</span>
                  {meta.label}
                </p>
                <p className="font-mono text-xs text-slate-500">{meta.entryHint}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Tag tone={FINANCE_BADGE_TONE_MAP[voucherMeta.variant]}>
                  {voucherMeta.shortLabel || voucherMeta.label}
                </Tag>
                <span className="font-mono text-sm font-bold tabular-nums text-primary">
                  {formatCurrency(step.totalAmount)}
                </span>
              </div>
            </div>
            <StepEntries step={step} />
          </div>
        );
      })}
    </section>
  );
}
