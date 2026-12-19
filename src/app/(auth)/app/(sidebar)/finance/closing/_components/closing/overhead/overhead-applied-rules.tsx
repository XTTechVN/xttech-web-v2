'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import {
  OVERHEAD_ALLOCATION_BASIS_MAP,
  OVERHEAD_COST_BEHAVIOR_MAP,
  OVERHEAD_RULE_ACCOUNTS,
} from '@/config/finance-overhead';
import type { OverheadRule } from '@/types';

export interface OverheadAppliedRulesProps {
  rules: OverheadRule[];
}

const accountLabel = (code: string) => OVERHEAD_RULE_ACCOUNTS.find((a) => a.code === code)?.label ?? '';

/** Nhóm TK 627x nào đã dùng tiêu thức nào trong lần xem trước này */
export function OverheadAppliedRules({ rules }: OverheadAppliedRulesProps) {
  return (
    <section className="space-y-2 rounded-block border border-slate-200/80 bg-white p-3" aria-label="Quy tắc tiêu thức đang áp dụng">
      <h3 className="font-heading text-sm font-semibold text-slate-800">Tiêu thức theo nhóm tài khoản</h3>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rules.map((r) => {
          const meta = OVERHEAD_ALLOCATION_BASIS_MAP[r.basis];
          return (
            <li key={r.accountCode} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 text-slate-700">
                <span className="font-mono font-bold text-slate-900">{r.accountCode}</span>
                <span className="ml-2 text-xs text-slate-500">{accountLabel(r.accountCode)}</span>
              </span>
              <span className="flex flex-wrap items-center justify-end gap-1">
                {r.costBehavior === 'fixed' && <Tag tone="amber">{OVERHEAD_COST_BEHAVIOR_MAP.fixed}</Tag>}
                <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
