'use client';

import React from 'react';
import { AccessDenied } from '@/components/access-denied';
import { FinancePageHeader, useFinanceShell } from '@/components/finance/shell';
import { useCan } from '@/hooks';
import { BankView } from './_components/bank';

function FinanceBankContent() {
  const { openCreateVoucher, openEditVoucher, openVoucherDetail, openVoidVoucher } =
    useFinanceShell();

  return (
    <div className="flex w-full flex-col gap-4 p-4 text-slate-800">
      <FinancePageHeader page="bank" />
      <BankView
        onCreateVoucher={openCreateVoucher}
        onEditVoucher={openEditVoucher}
        onOpenVoucherDetail={openVoucherDetail}
        onVoidVoucher={openVoidVoucher}
      />
    </div>
  );
}

export default function FinanceBankPage() {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('finance:read')) return <AccessDenied />;
  return <FinanceBankContent />;
}
