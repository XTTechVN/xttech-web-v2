'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getVoucher } from '@/actions/finance';
import { useLinkedRecord } from '@/hooks/use-linked-record';
import { FinanceModalsHost } from './finance-modals-host';
import { INITIAL_FINANCE_MODALS_STATE, type FinanceModalsState } from './finance-modals-state';
import { FinanceShellContext, type FinanceShellValue } from './finance-shell-context';

// Đặt ở layout của /app/finance: layout không unmount khi đổi trang nên refreshSignal và hộp thoại dùng chung còn nguyên
export function FinanceShellProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [modals, setModals] = useState<FinanceModalsState>(INITIAL_FINANCE_MODALS_STATE);

  const refreshAll = useCallback(async () => {
    setRefreshSignal((prev) => prev + 1);
    await queryClient.invalidateQueries({ queryKey: ['finance'] });
  }, [queryClient]);

  const openCreateVoucher = useCallback<FinanceShellValue['openCreateVoucher']>((options) => {
    setModals((m) => ({
      ...m,
      voucherFormMounted: true,
      voucherForm: {
        isOpen: true,
        defaultMode: options?.mode,
        defaultVoucherType: options?.voucherType,
        defaultBankAccountId: options?.bankAccountId,
      },
    }));
  }, []);

  const openEditVoucher = useCallback<FinanceShellValue['openEditVoucher']>((voucher) => {
    setModals((m) => ({
      ...m,
      voucherFormMounted: true,
      voucherForm: { isOpen: true, voucherId: voucher.id, defaultMode: 'accountant' },
    }));
  }, []);

  const openVoucherDetail = useCallback((voucherId: number) => {
    setModals((m) => ({ ...m, detailVoucherId: voucherId }));
  }, []);

  // ?id= từ chuông / thông báo đẩy (cash, bank, closing); nạp sẵn cache để hộp chi tiết không hiện bản cũ
  useLinkedRecord({
    queryKey: ['finance', 'linked-voucher'],
    fetcher: getVoucher,
    onLoaded: (voucher) => {
      queryClient.setQueryData(['finance', 'voucher', voucher.id], voucher);
      openVoucherDetail(voucher.id);
    },
  });

  const openVoidVoucher = useCallback<FinanceShellValue['openVoidVoucher']>((voucher) => {
    setModals((m) => ({ ...m, voidVoucher: voucher }));
  }, []);

  const openOpeningBalance = useCallback(() => {
    setModals((m) => ({
      ...m,
      openingBalanceModal: { isOpen: true, mountKey: m.openingBalanceModal.mountKey + 1 },
    }));
  }, []);

  const value = useMemo<FinanceShellValue>(
    () => ({
      refreshSignal,
      refreshAll,
      openCreateVoucher,
      openEditVoucher,
      openVoucherDetail,
      openVoidVoucher,
      openOpeningBalance,
    }),
    [
      refreshSignal,
      refreshAll,
      openCreateVoucher,
      openEditVoucher,
      openVoucherDetail,
      openVoidVoucher,
      openOpeningBalance,
    ],
  );

  return (
    <FinanceShellContext.Provider value={value}>
      {children}
      <FinanceModalsHost
        state={modals}
        onCloseVoucherForm={() => setModals((m) => ({ ...m, voucherForm: { isOpen: false } }))}
        onCloseDetail={() => setModals((m) => ({ ...m, detailVoucherId: null }))}
        onEditFromDetail={(voucher) =>
          setModals((m) => ({
            ...m,
            detailVoucherId: null,
            voucherFormMounted: true,
            voucherForm: { isOpen: true, initialData: voucher, defaultMode: 'accountant' },
          }))
        }
        onVoidFromDetail={(voucher) =>
          setModals((m) => ({ ...m, detailVoucherId: null, voidVoucher: voucher }))
        }
        onCloseVoid={() => setModals((m) => ({ ...m, voidVoucher: null }))}
        onCloseOpeningBalance={() =>
          setModals((m) => ({
            ...m,
            openingBalanceModal: { ...m.openingBalanceModal, isOpen: false },
          }))
        }
        onDataMutated={refreshAll}
      />
    </FinanceShellContext.Provider>
  );
}
