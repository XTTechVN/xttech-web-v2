'use client';

import React from 'react';
import { Tabs } from '@/components-remake';
import { useFinanceSubTab } from '@/hooks/finance';
import type {
  Account,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
} from '@/types';
import { AR_AP_SUBTABS } from './debts.constants';
import { EmployeeAdvanceSection } from './employee-advance-section';
import { PartnerAgingSection } from './partner-aging-section';
import { PendingReturnTaxSection } from './pending-return-tax-section';
import { SettlementListSection } from './settlement-list-section';
import { SourceQueueSection } from './source-queue-section';

export interface DebtsViewProps {
  accounts: Account[];
  bankAccounts: BankAccount[];
  costItems: CostItem[];
  autoPostingTemplates: AutoPostingTemplate[];
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoucherChanged?: () => void;
}

export function DebtsView({
  accounts,
  bankAccounts,
  costItems,
  autoPostingTemplates,
  refreshSignal = 0,
  onOpenVoucherDetail,
  onVoucherChanged,
}: DebtsViewProps) {
  const [subTab, setSubTab] = useFinanceSubTab(
    AR_AP_SUBTABS.map((t) => t.value),
    'source_queue',
  );

  return (
    <div className="space-y-4">
      <Tabs
        label="Khu vực công nợ"
        tabs={AR_AP_SUBTABS}
        value={subTab}
        onChange={setSubTab}
        className="px-0"
      />

      {subTab === 'source_queue' && (
        <SourceQueueSection
          accounts={accounts}
          bankAccounts={bankAccounts}
          costItems={costItems}
          templates={autoPostingTemplates}
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onVoucherImported={onVoucherChanged}
        />
      )}

      {subTab === 'settlement' && <SettlementListSection refreshSignal={refreshSignal} />}

      {subTab === 'receivable' && (
        <PartnerAgingSection
          key="receivable"
          kind="receivable"
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'payable' && (
        <>
          <PendingReturnTaxSection refreshSignal={refreshSignal} />
          <PartnerAgingSection
            key="payable"
            kind="payable"
            refreshSignal={refreshSignal}
            onOpenVoucherDetail={onOpenVoucherDetail}
          />
        </>
      )}

      {subTab === 'advance' && (
        <EmployeeAdvanceSection
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}
    </div>
  );
}
