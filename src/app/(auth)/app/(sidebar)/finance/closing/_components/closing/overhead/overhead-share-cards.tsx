'use client';

import React from 'react';
import { OVERHEAD_BASE_LABEL_MAP } from '@/config/finance-overhead';
import type { OverheadAllocationProjectShare } from '@/types';
import { formatCurrency } from '@/utils';
import type { OverheadBaseKind } from '@/utils/finance';
import { formatPlainNumber } from './overhead-adjustments';
import { OverheadShareNote } from './overhead-share-note';

export interface OverheadShareCardsProps {
  shares: OverheadAllocationProjectShare[];
  /** Ý nghĩa của `baseAmount`: tiền cơ sở, số đo tự chọn hay tổng đã phân bổ */
  baseKind: OverheadBaseKind;
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={strong ? 'text-right font-mono text-sm font-bold tabular-nums text-primary' : 'text-right font-mono text-sm tabular-nums text-slate-800'}>
        {value}
      </dd>
    </div>
  );
}

/** Phân bổ theo công trình dạng thẻ cho màn nhỏ hơn 1024px (thay cho bảng rộng) */
export function OverheadShareCards({ shares, baseKind }: OverheadShareCardsProps) {
  const manualBase = baseKind === 'manual';
  return (
    <ul className="space-y-2 lg:hidden">
      {shares.map((s) => (
        <li key={s.projectId} className="rounded-block border border-slate-200/80 bg-white p-3">
          <p className="text-sm [overflow-wrap:anywhere]">
            <span className="font-mono font-bold text-slate-900">{s.projectCode}</span>
            <span className="ml-2 font-medium text-slate-800">{s.projectName}</span>
          </p>
          <dl className="mt-2 space-y-1">
            <Row
              label={OVERHEAD_BASE_LABEL_MAP[baseKind].column}
              value={manualBase ? formatPlainNumber(s.baseAmount) : formatCurrency(s.baseAmount)}
            />
            <Row label="Tỷ trọng" value={`${s.ratioPercent}%`} />
            <Row label="Phân bổ Được trừ" value={formatCurrency(s.allocatedDeductible)} />
            <Row label="Phân bổ Loại trừ (B4)" value={formatCurrency(s.allocatedNonDeductible)} />
            <Row label="Tổng phân bổ" value={formatCurrency(s.allocatedDeductible + s.allocatedNonDeductible)} strong />
          </dl>
          {(s.isManual || s.adjustmentNote) && (
            <div className="mt-2 border-t border-slate-100 pt-2">
              <OverheadShareNote share={s} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
