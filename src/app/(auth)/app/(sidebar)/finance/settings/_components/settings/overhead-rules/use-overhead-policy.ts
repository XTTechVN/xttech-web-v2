'use client';

import { useState } from 'react';
import {
  OVERHEAD_RULE_ACCOUNTS,
  OVERHEAD_RULE_SUGGESTIONS,
  OVERHEAD_SUGGESTED_EXCLUDED_STATUSES,
} from '@/config/finance-overhead';
import type {
  AccountingRegime,
  FiscalYearConfig,
  FiscalYearConfigUpdate,
  OverheadAllocationBasis,
  OverheadCostBehavior,
  OverheadRule,
} from '@/types';

/** `basis` rỗng = nhóm dùng tiêu thức cả năm (không có quy tắc nên không có loại chi phí) */
export type OverheadRuleDraft = Record<string, { basis: OverheadAllocationBasis | ''; costBehavior: OverheadCostBehavior }>;

function toDraft(rules: OverheadRule[] | undefined): OverheadRuleDraft {
  const draft: OverheadRuleDraft = {};
  OVERHEAD_RULE_ACCOUNTS.forEach((a) => {
    const rule = rules?.find((r) => r.accountCode === a.code);
    draft[a.code] = { basis: rule?.basis ?? '', costBehavior: rule?.costBehavior ?? 'variable' };
  });
  return draft;
}

const toRules = (draft: OverheadRuleDraft): OverheadRule[] =>
  OVERHEAD_RULE_ACCOUNTS.flatMap((a) => {
    const { basis, costBehavior } = draft[a.code];
    return basis ? [{ accountCode: a.code, basis, costBehavior }] : [];
  });

const sorted = (list: string[]) => [...list].sort();

/** Quy tắc tiêu thức theo nhóm TK 627x, trạng thái công trình bị loại và công suất bình thường: nháp, so sánh với cấu hình đã lưu, gợi ý */
export function useOverheadPolicy(config: FiscalYearConfig | null) {
  const [rules, setRules] = useState<OverheadRuleDraft>(() => toDraft(config?.overheadRules));
  const [statuses, setStatuses] = useState<string[]>(() => config?.excludedProjectStatuses ?? []);

  // 0 = bỏ trống = tắt
  const [capacity, setCapacity] = useState<number>(() => config?.normalCapacityBaseMonthly ?? 0);

  const capacityModified = capacity !== (config?.normalCapacityBaseMonthly ?? 0);
  const rulesModified =
    JSON.stringify(toRules(rules)) !== JSON.stringify(toRules(toDraft(config?.overheadRules)));
  const statusesModified =
    JSON.stringify(sorted(statuses)) !== JSON.stringify(sorted(config?.excludedProjectStatuses ?? []));
  const isModified = rulesModified || statusesModified || capacityModified;

  return {
    rules,
    statuses,
    isModified,
    capacity,
    setCapacity,
    hasFixedRule: toRules(rules).some((r) => r.costBehavior === 'fixed'),
    setRule: (code: string, patch: Partial<OverheadRuleDraft[string]>) =>
      setRules((prev) => ({ ...prev, [code]: { ...prev[code], ...patch } })),
    toggleStatus: (status: string) =>
      setStatuses((prev) => (prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status])),
    /** Điền sẵn, chưa lưu; giữ nguyên loại chi phí đang chọn */
    applySuggestion: () => {
      setRules((prev) =>
        toDraft(
          Object.entries(OVERHEAD_RULE_SUGGESTIONS).map(([accountCode, basis]) => ({
            accountCode,
            basis,
            costBehavior: prev[accountCode]?.costBehavior ?? 'variable',
          })),
        ),
      );
      setStatuses([...OVERHEAD_SUGGESTED_EXCLUDED_STATUSES]);
    },
    /** Phần thêm vào body PUT: chỉ gửi mục thực sự đổi; TT133 không có quy tắc theo nhóm 627x nên không gửi quy tắc và công suất */
    payload: (
      regime: AccountingRegime | null,
    ): Pick<FiscalYearConfigUpdate, 'overheadRules' | 'excludedProjectStatuses' | 'normalCapacityBaseMonthly'> => ({
      ...(rulesModified && regime !== 'tt133' ? { overheadRules: toRules(rules) } : {}),
      ...(statusesModified ? { excludedProjectStatuses: statuses } : {}),
      ...(capacityModified && regime !== 'tt133' ? { normalCapacityBaseMonthly: capacity > 0 ? capacity : null } : {}),
    }),
  };
}
