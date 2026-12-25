'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabState } from '@/components-remake';
import { getBankAccounts } from '@/actions/finance';
import { useFinanceSubTab } from '@/hooks/finance';
import type { BankAccount, VoucherSummary, VoucherType } from '@/types';
import { BANK_SUB_TABS } from './bank.constants';
import { BankAccountCards } from './bank-account-cards';
import { JetpayBankingBanner } from './jetpay-banking-banner';
import { JetpayPreviewDrawer } from './jetpay-preview-drawer';
import { BankVouchersPanel } from './bank-vouchers-panel';
import { BankLedgerPanel } from './bank-ledger-panel';
import { StatementPanel } from './statement';

export interface BankViewProps {
  onCreateVoucher: (options?: {
    mode?: 'workshop' | 'accountant';
    voucherType?: VoucherType;
    bankAccountId?: number;
  }) => void;
  onEditVoucher: (voucher: VoucherSummary) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoidVoucher: (voucher: VoucherSummary) => void;
}

export function BankView({
  onCreateVoucher,
  onEditVoucher,
  onOpenVoucherDetail,
  onVoidVoucher,
}: BankViewProps) {
  const [subTab, setSubTab] = useFinanceSubTab(
    BANK_SUB_TABS.map((t) => t.value),
    'vouchers',
  );
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [localJetpay, setLocalJetpay] = useState<{
    open: boolean;
    title: string;
    bank: BankAccount | null;
  }>({ open: false, title: '', bank: null });

  const { data: banksRes, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'bank-accounts', 'all'],
    queryFn: () => getBankAccounts({ isActive: true, limit: 100 }),
  });

  const banks = useMemo(() => banksRes?.items || [], [banksRes]);
  const selectedBank = useMemo(
    () => banks.find((b) => b.id === selectedBankId) || null,
    [banks, selectedBankId],
  );

  const handleJetpayClick = (actionTitle: string, bank?: BankAccount | null) => {
    setLocalJetpay({ open: true, title: actionTitle, bank: bank || null });
  };

  return (
    <div className="space-y-3">
      <JetpayBankingBanner selectedBank={selectedBank} onOpenPreview={handleJetpayClick} />

      <TabState
        loading={isLoading}
        error={isError && banks.length === 0}
        onRetry={() => refetch()}
        empty={banks.length === 0}
        emptyText="Chưa có tài khoản ngân hàng nào. Vào trang Thiết lập, mục “Quỹ TK 1111 & Ngân hàng”, để thêm tài khoản ngân hàng công ty."
      >
        <BankAccountCards
          banks={banks}
          selectedBankId={selectedBankId}
          onSelectBank={setSelectedBankId}
          onQuickCreate={(voucherType, bankAccountId) =>
            onCreateVoucher({ mode: 'accountant', voucherType, bankAccountId })
          }
          onOpenLedger={(bank) => {
            setSelectedBankId(bank.id);
            setSubTab('ledger');
          }}
        />
      </TabState>

      {/* Tab nằm dưới các thẻ tài khoản: không tự cuộn để lúc mở trang không bị nhảy xuống */}
      <Tabs
        label="Mục của Ngân hàng"
        tabs={BANK_SUB_TABS}
        value={subTab}
        onChange={setSubTab}
        autoScroll={false}
        className="px-0"
      />

      {subTab === 'statement' ? (
        <StatementPanel banks={banks} selectedBankId={selectedBankId} onSelectBankId={setSelectedBankId} />
      ) : subTab === 'vouchers' ? (
        <BankVouchersPanel
          banks={banks}
          selectedBankId={selectedBankId}
          onSelectBankId={setSelectedBankId}
          onCreateVoucher={(voucherType, bankAccountId) =>
            onCreateVoucher({ mode: 'accountant', voucherType, bankAccountId })
          }
          onEditVoucher={onEditVoucher}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onVoidVoucher={onVoidVoucher}
        />
      ) : (
        <BankLedgerPanel
          banks={banks}
          selectedBankId={selectedBankId}
          onSelectBankId={setSelectedBankId}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}

      <JetpayPreviewDrawer
        isOpen={localJetpay.open}
        onClose={() => setLocalJetpay((prev) => ({ ...prev, open: false }))}
        actionTitle={localJetpay.title}
        bankAccount={localJetpay.bank}
      />
    </div>
  );
}
