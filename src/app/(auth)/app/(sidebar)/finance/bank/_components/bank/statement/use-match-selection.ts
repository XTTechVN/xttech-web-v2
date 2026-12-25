'use client';

import { useState } from 'react';
import type {
  BankStatementDirection,
  BankStatementLine,
  BankStatementMatchInput,
  VoucherStatus,
} from '@/types';
import { signedAmount } from './statement.utils';

export interface PickedVoucher {
  voucherId: number;
  direction: BankStatementDirection;
  voucherNo: string;
  voucherStatus: VoucherStatus;
  amount: number;
}

export const pickedKey = (v: { voucherId: number; direction: BankStatementDirection }) =>
  `${v.voucherId}-${v.direction}`;

export const sumPicked = (picked: PickedVoucher[]) =>
  picked.reduce((total, v) => total + signedAmount(v.direction, v.amount), 0);

export const toMatchInputs = (picked: PickedVoucher[]): BankStatementMatchInput[] =>
  picked.map(({ voucherId, direction, amount }) => ({ voucherId, direction, amount }));

/** Chứng từ đang chọn để ghép với một dòng sao kê; khởi đầu là các ghép còn hợp lệ */
export function useMatchSelection(line: BankStatementLine) {
  const [picked, setPicked] = useState<PickedVoucher[]>(() =>
    line.matches
      .filter((m) => m.isValid)
      .map(({ voucherId, direction, voucherNo, voucherStatus, amount }) => ({
        voucherId,
        direction,
        voucherNo,
        voucherStatus,
        amount,
      })),
  );
  const total = sumPicked(picked);
  const need = line.amount - total;

  return {
    picked,
    total,
    need,
    isPicked: (key: string) => picked.some((v) => pickedKey(v) === key),
    add: (voucher: PickedVoucher) =>
      setPicked((prev) => [...prev.filter((v) => pickedKey(v) !== pickedKey(voucher)), voucher]),
    remove: (key: string) => setPicked((prev) => prev.filter((v) => pickedKey(v) !== key)),
    setAmount: (key: string, amount: number) =>
      setPicked((prev) => prev.map((v) => (pickedKey(v) === key ? { ...v, amount } : v))),
  };
}
