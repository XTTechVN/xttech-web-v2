'use client';

import React from 'react';
import { Tabs } from '@/components-remake';
import { useFinanceSubTab } from '@/hooks/finance';
import type { Account } from '@/types';
import { CitB4Section } from './cit-b4-section';
import { TaxInvoicesSection } from './tax-invoices-section';
import { TAX_SUBTABS } from './tax.constants';
import { VatLedgerSection } from './vat-ledger-section';

export interface TaxViewProps {
  accounts: Account[];
  canViewStatutoryTax?: boolean;
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function TaxView({
  accounts,
  canViewStatutoryTax = false,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: TaxViewProps) {
  const [subTab, setSubTab] = useFinanceSubTab(
    TAX_SUBTABS.map((t) => t.value),
    'invoices',
  );

  return (
    <div className="space-y-4">
      <Tabs
        label="Nghiệp vụ thuế"
        tabs={TAX_SUBTABS}
        value={subTab}
        onChange={setSubTab}
        className="px-0"
      />

      {subTab === 'invoices' && (
        <TaxInvoicesSection
          accounts={accounts}
          canViewStatutoryTax={canViewStatutoryTax}
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'vat_ledger' && (
        <VatLedgerSection
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      {subTab === 'cit_b4' && (
        <CitB4Section
          refreshSignal={refreshSignal}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}
    </div>
  );
}
