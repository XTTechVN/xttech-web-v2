'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { useFinanceSetting } from '@/hooks/finance';
import { StatutoryTaxView } from './_components/statutory';

function FinanceStatutoryContent() {
  const { refreshSignal, openVoucherDetail } = useFinanceShell();
  const setting = useFinanceSetting();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="statutory" />
      <StatutoryTaxView
        setting={setting}
        refreshSignal={refreshSignal}
        onOpenVoucherDetail={openVoucherDetail}
      />
    </div>
  );
}

export default function FinanceStatutoryPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read') || !can('finance_statutory:read')) return <AccessDenied />;
  return <FinanceStatutoryContent />;
}
