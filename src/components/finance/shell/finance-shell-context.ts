'use client';

import { createContext, useContext } from 'react';
import type { VoucherEditorMode } from '@/components/finance/voucher-editor';
import type { VoucherDetail, VoucherSummary, VoucherType } from '@/types';

export interface FinanceShellValue {
  /** Tăng sau mỗi lần dữ liệu đổi; query ngoài prefix `['finance']` đưa giá trị này vào queryKey */
  refreshSignal: number;
  refreshAll: () => Promise<void>;
  openCreateVoucher: (options?: {
    mode?: VoucherEditorMode;
    voucherType?: VoucherType;
    bankAccountId?: number;
  }) => void;
  openEditVoucher: (voucher: VoucherSummary) => void;
  openVoucherDetail: (voucherId: number) => void;
  openVoidVoucher: (voucher: VoucherSummary | VoucherDetail) => void;
  openOpeningBalance: () => void;
}

export const FinanceShellContext = createContext<FinanceShellValue | null>(null);

export function useFinanceShell(): FinanceShellValue {
  const value = useContext(FinanceShellContext);
  if (!value) {
    throw new Error('useFinanceShell phải được dùng bên trong FinanceShellProvider');
  }
  return value;
}
