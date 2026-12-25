'use client';

import React from 'react';
import { Tabs } from '@/components-remake';
import { reconciliationHref } from '@/config/finance-reconciliation';
import { useFinanceSubTab } from '@/hooks/finance';
import { ClosingWizardSection } from './closing-wizard-section';
import { GL_SUBTABS } from './closing.constants';
import { FixedAssetDepreciationPanel } from './fixed-asset-depreciation-panel';
import { InventoryReconciliationSection } from './inventory-reconciliation';
import { JournalVouchersSection } from './journal-vouchers-section';
import { OverheadAllocationPanel } from './overhead-allocation-panel';
import { PeriodLocksSection } from './period-locks-section';

export interface ClosingViewProps {
  refreshSignal?: number;
  onOpenOpeningBalance: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoucherChanged?: () => void;
}

export function ClosingView({
  refreshSignal = 0,
  onOpenOpeningBalance,
  onOpenVoucherDetail,
  onVoucherChanged,
}: ClosingViewProps) {
  const [subTab, setSubTab] = useFinanceSubTab(
    GL_SUBTABS.map((t) => t.value),
    'journal',
  );

  return (
    <div className="space-y-4">
      <Tabs
        label="Nghiệp vụ tổng hợp và khóa kỳ"
        tabs={GL_SUBTABS}
        value={subTab}
        onChange={setSubTab}
        className="px-0"
      />

      {subTab === 'journal' && (
        <JournalVouchersSection
          refreshSignal={refreshSignal}
          onOpenOpeningBalance={onOpenOpeningBalance}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onVoucherChanged={onVoucherChanged}
        />
      )}

      {subTab === 'fixed_asset_depreciation' && (
        <FixedAssetDepreciationPanel
          onOpenVoucherDetail={onOpenVoucherDetail}
          onDepreciated={onVoucherChanged}
        />
      )}

      {subTab === 'overhead_allocation' && (
        <OverheadAllocationPanel
          onOpenVoucherDetail={onOpenVoucherDetail}
          onAllocated={onVoucherChanged}
        />
      )}

      {subTab === 'closing' && (
        <ClosingWizardSection
          onOpenVoucherDetail={onOpenVoucherDetail}
          onClosingExecuted={onVoucherChanged}
          onNavigateTab={(tab, { year, month }) => {
            // Đối soát phải mở đúng tháng đang kết chuyển
            if (tab === 'inventory_reconciliation') window.history.replaceState(null, '', reconciliationHref(year, month));
            else setSubTab(tab);
          }}
        />
      )}

      {subTab === 'inventory_reconciliation' && (
        <InventoryReconciliationSection
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'period_locks' && (
        <PeriodLocksSection refreshSignal={refreshSignal} />
      )}
    </div>
  );
}
