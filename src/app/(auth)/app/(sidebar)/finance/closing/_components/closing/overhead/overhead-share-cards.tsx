'use client';

import React from 'react';
import type { OverheadAllocationProjectShare } from '@/types';
import { formatCurrency } from '@/utils';
import { formatPlainNumber } from './overhead-adjustments';
import { OverheadShareNote } from './overhead-share-note';

export interface OverheadShareCardsProps {
  shares: OverheadAllocationProjectShare[];
  /** Cơ sở là số đo tự chọn, không phải tiền */
  manualBase?: boolean;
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
export function OverheadShareCards({ shares, manualBase = false }: OverheadShareCardsProps) {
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
              label={manualBase ? 'Cơ sở nhập tay (đơn vị tự chọn)' : 'Cơ sở trực tiếp'}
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
