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
  OverheadRule,
} from '@/types';

/** Giá trị rỗng = nhóm dùng tiêu thức cả năm */
export type OverheadRuleDraft = Record<string, OverheadAllocationBasis | ''>;

function toDraft(rules: OverheadRule[] | undefined): OverheadRuleDraft {
  const draft: OverheadRuleDraft = {};
  OVERHEAD_RULE_ACCOUNTS.forEach((a) => {
    draft[a.code] = rules?.find((r) => r.accountCode === a.code)?.basis ?? '';
  });
  return draft;
}

const toRules = (draft: OverheadRuleDraft): OverheadRule[] =>
  OVERHEAD_RULE_ACCOUNTS.flatMap((a) => {
    const basis = draft[a.code];
    return basis ? [{ accountCode: a.code, basis }] : [];
  });

const sorted = (list: string[]) => [...list].sort();

/** Quy tắc tiêu thức theo nhóm TK 627x và trạng thái công trình bị loại: nháp, so sánh với cấu hình đã lưu, gợi ý */
export function useOverheadPolicy(config: FiscalYearConfig | null) {
  const [rules, setRules] = useState<OverheadRuleDraft>(() => toDraft(config?.overheadRules));
  const [statuses, setStatuses] = useState<string[]>(() => config?.excludedProjectStatuses ?? []);

  const rulesModified =
    JSON.stringify(toRules(rules)) !== JSON.stringify(toRules(toDraft(config?.overheadRules)));
  const statusesModified =
    JSON.stringify(sorted(statuses)) !== JSON.stringify(sorted(config?.excludedProjectStatuses ?? []));
  const isModified = rulesModified || statusesModified;

  return {
    rules,
    statuses,
    isModified,
    setRule: (code: string, basis: OverheadAllocationBasis | '') => setRules((prev) => ({ ...prev, [code]: basis })),
    toggleStatus: (status: string) =>
      setStatuses((prev) => (prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status])),
    /** Điền sẵn, chưa lưu */
    applySuggestion: () => {
      setRules(toDraft(Object.entries(OVERHEAD_RULE_SUGGESTIONS).map(([accountCode, basis]) => ({ accountCode, basis }))));
      setStatuses([...OVERHEAD_SUGGESTED_EXCLUDED_STATUSES]);
    },
    /** Phần thêm vào body PUT: chỉ gửi mảng thực sự đổi; TT133 không có quy tắc theo nhóm 627x nên không gửi `overheadRules` */
    payload: (regime: AccountingRegime | null): Pick<FiscalYearConfigUpdate, 'overheadRules' | 'excludedProjectStatuses'> => ({
      ...(rulesModified && regime !== 'tt133' ? { overheadRules: toRules(rules) } : {}),
      ...(statusesModified ? { excludedProjectStatuses: statuses } : {}),
    }),
  };
}
