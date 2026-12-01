'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { useFinanceAccounts } from '@/hooks/finance';
import { ReportsView } from './_components/reports';

function FinanceReportsContent() {
  const canViewStatutoryTax = useCan().can('finance_statutory:read');
  const { refreshSignal, openVoucherDetail } = useFinanceShell();
  const accounts = useFinanceAccounts();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="reports" />
      <ReportsView
        accounts={accounts}
        canViewStatutoryTax={canViewStatutoryTax}
        refreshSignal={refreshSignal}
        onOpenVoucherDetail={openVoucherDetail}
      />
    </div>
  );
}

export default function FinanceReportsPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <FinanceReportsContent />;
}
