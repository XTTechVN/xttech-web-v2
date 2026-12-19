'use client';

import React from 'react';
import { Wand2 } from 'lucide-react';
import { Button } from '@/components-remake';
import type { AccountingRegime } from '@/types';
import { OverheadCapacityField } from './overhead-capacity-field';
import { OverheadRulesTable } from './overhead-rules-table';
import { OverheadStatusExclusion } from './overhead-status-exclusion';
import type { useOverheadPolicy } from './use-overhead-policy';

export interface OverheadPolicySectionProps {
  policy: ReturnType<typeof useOverheadPolicy>;
  regime: AccountingRegime | null;
  disabled: boolean;
}

/** Khối cài đặt: tiêu thức và loại chi phí theo nhóm TK 627x, công suất bình thường, trạng thái công trình bị loại */
export function OverheadPolicySection({ policy, regime, disabled }: OverheadPolicySectionProps) {
  const isTt133 = regime === 'tt133';
  return (
    <div className="space-y-3 rounded-control border border-slate-200/80 p-3">
      {isTt133 ? (
        <p className="text-xs text-slate-600">
          Theo TT133, chi phí chung lấy từ 154 chưa gắn công trình, chỉ dùng tiêu thức cả năm (không chọn theo nhóm tài khoản, không áp công suất bình thường).
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h5 className="text-sm font-bold text-slate-900">Tiêu thức phân bổ chi phí chung theo nhóm tài khoản</h5>
              <p className="mt-0.5 text-xs text-slate-500">Để trống thì nhóm đó dùng tiêu thức cả năm ở trên. Chọn tiêu thức riêng mới đặt được loại chi phí Cố định / Biến đổi.</p>
            </div>
            <Button variant="outline" icon={<Wand2 size={16} />} disabled={disabled} onClick={policy.applySuggestion}>
              Dùng gợi ý
            </Button>
          </div>
          <OverheadRulesTable rules={policy.rules} regime={regime} disabled={disabled} onChange={policy.setRule} />
          <OverheadCapacityField
            value={policy.capacity}
            hasFixedRule={policy.hasFixedRule}
            disabled={disabled}
            onChange={policy.setCapacity}
          />
        </>
      )}

      <div>
        <h5 className="text-sm font-bold text-slate-900">Loại công trình khỏi phân bổ theo trạng thái</h5>
        <p className="mb-1 text-xs text-slate-500">Công trình có trạng thái được tích sẽ không nhận chi phí chung.</p>
        <OverheadStatusExclusion selected={policy.statuses} disabled={disabled} onToggle={policy.toggleStatus} />
      </div>
    </div>
  );
}
