'use client';

import React from 'react';
import { Select } from '@/components-remake';
import { getOverheadBasisOptions, OVERHEAD_COST_BEHAVIOR_OPTIONS, OVERHEAD_RULE_ACCOUNTS } from '@/config/finance-overhead';
import type { AccountingRegime, OverheadAllocationBasis, OverheadCostBehavior } from '@/types';
import type { OverheadRuleDraft } from './use-overhead-policy';

export interface OverheadRulesTableProps {
  rules: OverheadRuleDraft;
  regime: AccountingRegime | null;
  disabled: boolean;
  onChange: (accountCode: string, patch: Partial<OverheadRuleDraft[string]>) => void;
}

/** Mỗi nhóm TK 627x chọn tiêu thức riêng và loại chi phí, hoặc để trống để dùng tiêu thức cả năm */
export function OverheadRulesTable({ rules, regime, disabled, onChange }: OverheadRulesTableProps) {
  const options = getOverheadBasisOptions(regime);
  return (
    <ul className="divide-y divide-slate-100 rounded-control border border-slate-200/80" aria-label="Tiêu thức theo nhóm tài khoản">
      {OVERHEAD_RULE_ACCOUNTS.map((a) => (
        <li key={a.code} className="grid grid-cols-1 items-center gap-2 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)_minmax(0,9rem)]">
          <p className="text-sm text-slate-800">
            <span className="font-mono font-bold text-slate-900">{a.code}</span>
            <span className="ml-2">{a.label}</span>
          </p>
          <Select
            label={`Tiêu thức cho TK ${a.code}`}
            labelClassName="sr-only"
            value={rules[a.code]?.basis ?? ''}
            options={options}
            clearLabel="Dùng tiêu thức cả năm"
            placeholder="Dùng tiêu thức cả năm"
            disabled={disabled}
            onChange={(v) => onChange(a.code, { basis: v as OverheadAllocationBasis | '' })}
          />
          <Select
            label={`Loại chi phí của TK ${a.code}`}
            labelClassName="sr-only"
            value={rules[a.code]?.basis ? rules[a.code].costBehavior : 'variable'}
            options={OVERHEAD_COST_BEHAVIOR_OPTIONS}
            disabled={disabled || !rules[a.code]?.basis}
            onChange={(v) => onChange(a.code, { costBehavior: v as OverheadCostBehavior })}
          />
        </li>
      ))}
    </ul>
  );
}
