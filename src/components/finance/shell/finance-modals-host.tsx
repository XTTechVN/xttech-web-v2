'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { VoidVoucherDrawer, VoucherDetailDrawer } from '@/components/finance/voucher';
import type { VoucherDetail, VoucherSummary } from '@/types';
import type { FinanceModalsState } from './finance-modals-state';

// Hai hộp thoại nặng: chỉ tải mã khi mở lần đầu (import thẳng file, không qua barrel)
const VoucherFormDrawer = dynamic(
  () =>
    import('@/components/finance/voucher/voucher-form-drawer').then(
      (m) => m.VoucherFormDrawer,
    ),
  { ssr: false },
);

const OpeningBalanceDrawer = dynamic(
  () =>
    import('@/components/finance/opening-balance/opening-balance-drawer').then(
      (m) => m.OpeningBalanceDrawer,
    ),
  { ssr: false },
);

interface FinanceModalsHostProps {
  state: FinanceModalsState;
  onCloseVoucherForm: () => void;
  onCloseDetail: () => void;
  onEditFromDetail: (voucher: VoucherDetail) => void;
  onVoidFromDetail: (voucher: VoucherSummary | VoucherDetail) => void;
  onCloseVoid: () => void;
  onCloseOpeningBalance: () => void;
  onDataMutated: () => Promise<void> | void;
}

export function FinanceModalsHost({
  state,
  onCloseVoucherForm,
  onCloseDetail,
  onEditFromDetail,
  onVoidFromDetail,
  onCloseVoid,
  onCloseOpeningBalance,
  onDataMutated,
}: FinanceModalsHostProps) {
  return (
    <>
      {state.voucherFormMounted && (
        <VoucherFormDrawer
          isOpen={state.voucherForm.isOpen}
          onClose={onCloseVoucherForm}
          voucherId={state.voucherForm.voucherId}
          initialData={state.voucherForm.initialData}
          defaultMode={state.voucherForm.defaultMode}
          defaultVoucherType={state.voucherForm.defaultVoucherType}
          defaultBankAccountId={state.voucherForm.defaultBankAccountId}
          defaultHasValidInvoice={state.voucherForm.defaultHasValidInvoice}
          onSuccess={() => {
            onDataMutated();
          }}
        />
      )}

      <VoucherDetailDrawer
        isOpen={Boolean(state.detailVoucherId)}
        onClose={onCloseDetail}
        voucherId={state.detailVoucherId}
        onEdit={onEditFromDetail}
        onVoid={onVoidFromDetail}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      <VoidVoucherDrawer
        isOpen={Boolean(state.voidVoucher)}
        onClose={onCloseVoid}
        voucher={state.voidVoucher}
        onSuccess={() => {
          onDataMutated();
        }}
      />

      {state.openingBalanceModal.mountKey > 0 && (
        <OpeningBalanceDrawer
          key={`opening-${state.openingBalanceModal.mountKey}`}
          isOpen={state.openingBalanceModal.isOpen}
          onClose={onCloseOpeningBalance}
          onSuccess={() => {
            onDataMutated();
          }}
        />
      )}
    </>
  );
}
