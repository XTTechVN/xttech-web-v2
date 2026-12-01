'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import {
  useAutoPostingTemplates,
  useCostItems,
  useFinanceAccounts,
  useFinanceBankAccounts,
} from '@/hooks/finance';
import { DebtsView } from './_components/debts';

function FinanceDebtsContent() {
  const { refreshSignal, refreshAll, openVoucherDetail } = useFinanceShell();
  const accounts = useFinanceAccounts();
  const bankAccounts = useFinanceBankAccounts();
  const costItems = useCostItems();
  const autoPostingTemplates = useAutoPostingTemplates();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="debts" />
      <DebtsView
        accounts={accounts}
        bankAccounts={bankAccounts}
        costItems={costItems}
        autoPostingTemplates={autoPostingTemplates}
        refreshSignal={refreshSignal}
        onOpenVoucherDetail={openVoucherDetail}
        onVoucherChanged={refreshAll}
      />
    </div>
  );
}

export default function FinanceDebtsPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <FinanceDebtsContent />;
}
