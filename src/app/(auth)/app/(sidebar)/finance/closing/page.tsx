'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { useFinanceSetting } from '@/hooks/finance';
import { ClosingView } from './_components/closing';

function FinanceClosingContent() {
  const { refreshSignal, refreshAll, openOpeningBalance, openVoucherDetail } = useFinanceShell();
  const setting = useFinanceSetting();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="closing" createActions={['general_journal']} />
      <ClosingView
        accountingRegime={setting?.accountingRegime || 'tt99'}
        refreshSignal={refreshSignal}
        onOpenOpeningBalance={openOpeningBalance}
        onOpenVoucherDetail={openVoucherDetail}
        onVoucherChanged={refreshAll}
      />
    </div>
  );
}

export default function FinanceClosingPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <FinanceClosingContent />;
}
