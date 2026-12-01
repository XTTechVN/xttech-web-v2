'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { CashView } from './_components/cash';

function FinanceCashContent() {
  const { openEditVoucher, openVoucherDetail, openVoidVoucher } = useFinanceShell();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="cash" createActions={['cash_receipt', 'cash_payment']} />
      <CashView
        onEditVoucher={openEditVoucher}
        onOpenVoucherDetail={openVoucherDetail}
        onVoidVoucher={openVoidVoucher}
      />
    </div>
  );
}

export default function FinanceCashPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <FinanceCashContent />;
}
