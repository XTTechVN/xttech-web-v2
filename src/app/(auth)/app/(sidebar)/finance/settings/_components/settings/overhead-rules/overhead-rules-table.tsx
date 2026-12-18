'use client';

import React from 'react';
import { Select } from '@/components-remake';
import { getOverheadBasisOptions, OVERHEAD_RULE_ACCOUNTS } from '@/config/finance-overhead';
import type { AccountingRegime, OverheadAllocationBasis } from '@/types';
import type { OverheadRuleDraft } from './use-overhead-policy';

export interface OverheadRulesTableProps {
  rules: OverheadRuleDraft;
  regime: AccountingRegime | null;
  disabled: boolean;
  onChange: (accountCode: string, basis: OverheadAllocationBasis | '') => void;
}

/** Mỗi nhóm TK 627x chọn một tiêu thức riêng, hoặc để trống để dùng tiêu thức cả năm */
export function OverheadRulesTable({ rules, regime, disabled, onChange }: OverheadRulesTableProps) {
  const options = getOverheadBasisOptions(regime);
  return (
    <ul className="divide-y divide-slate-100 rounded-control border border-slate-200/80" aria-label="Tiêu thức theo nhóm tài khoản">
      {OVERHEAD_RULE_ACCOUNTS.map((a) => (
        <li key={a.code} className="grid grid-cols-1 items-center gap-2 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
          <p className="text-sm text-slate-800">
            <span className="font-mono font-bold text-slate-900">{a.code}</span>
            <span className="ml-2">{a.label}</span>
          </p>
          <Select
            label={`Tiêu thức cho TK ${a.code}`}
            labelClassName="sr-only"
            value={rules[a.code] ?? ''}
            options={options}
            clearLabel="Dùng tiêu thức cả năm"
            placeholder="Dùng tiêu thức cả năm"
            disabled={disabled}
            onChange={(v) => onChange(a.code, v as OverheadAllocationBasis | '')}
          />
        </li>
      ))}
    </ul>
  );
}
