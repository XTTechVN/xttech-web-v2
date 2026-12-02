'use client';

import React from 'react';
import { Tabs } from '@/components-remake';
import { useFinanceSubTab } from '@/hooks/finance';
import type { AccountingRegime } from '@/types';
import { ClosingWizardSection } from './closing-wizard-section';
import { GL_SUBTABS } from './closing.constants';
import { FixedAssetDepreciationPanel } from './fixed-asset-depreciation-panel';
import { JournalVouchersSection } from './journal-vouchers-section';
import { OverheadAllocationPanel } from './overhead-allocation-panel';
import { PeriodLocksSection } from './period-locks-section';

export interface ClosingViewProps {
  accountingRegime?: AccountingRegime;
  refreshSignal?: number;
  onOpenOpeningBalance: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoucherChanged?: () => void;
}

export function ClosingView({
  accountingRegime = 'tt99',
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
          accountingRegime={accountingRegime}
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
        />
      )}

      {subTab === 'period_locks' && (
        <PeriodLocksSection refreshSignal={refreshSignal} />
      )}
    </div>
  );
}
