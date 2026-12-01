'use client';

import React from 'react';
import { ArrowDownLeft, ArrowUpRight, BookOpen, Building2 } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { useCan } from '@/hooks';
import { formatCurrency } from '@/utils/currency';
import { cn } from '@/utils/cn';
import type { BankAccount, VoucherType } from '@/types';

export interface BankAccountCardsProps {
  banks: BankAccount[];
  selectedBankId: number | null;
  onSelectBank: (bankId: number | null) => void;
  onQuickCreate: (voucherType: VoucherType, bankAccountId: number) => void;
  onOpenLedger: (bankAccount: BankAccount) => void;
}

export function BankAccountCards({
  banks,
  selectedBankId,
  onSelectBank,
  onQuickCreate,
  onOpenLedger,
}: BankAccountCardsProps) {
  const canCreate = useCan().can('finance_voucher:create');

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {banks.map((bank) => {
        const isSelected = selectedBankId === bank.id;
        return (
          <div
            key={bank.id}
            onClick={() => onSelectBank(isSelected ? null : bank.id)}
            className={cn(
              'flex cursor-pointer flex-col justify-between gap-3 rounded-block border bg-white p-4 transition',
              isSelected
                ? 'border-primary ring-2 ring-primary/20'
                : 'border-slate-200/80 hover:border-primary/40',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <Building2 size={18} className="mt-0.5 flex-none text-primary" />
                <div className="min-w-0">
                  {/* Nút để chọn tài khoản bằng bàn phím; click nổi lên thẻ */}
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className="cursor-pointer text-left text-sm font-bold text-slate-900"
                  >
                    {bank.bankName}
                  </button>
                  <div className="mt-0.5">
                    <Tag tone="teal">{bank.code}</Tag>
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-semibold text-primary">
                    {bank.accountNumber}
                  </div>
                  <div className="text-xs text-slate-500 [overflow-wrap:anywhere]">
                    {bank.accountHolder} • TK {bank.glAccountCode || '1121'}
                  </div>
                </div>
              </div>
              <div className="flex-none text-right">
                <div className="text-xs text-slate-500">Số dư hiện tại</div>
                <div className="font-mono text-base font-bold tabular-nums text-primary">
                  {formatCurrency(bank.currentBalance)}
                </div>
                <div className="font-mono text-xs tabular-nums text-slate-500">
                  ĐK: {formatCurrency(bank.openingBalance)}
                </div>
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
              onClick={(e) => e.stopPropagation()}
            >
              {canCreate && (
                <>
                  <Button
                    variant="outline"
                    icon={<ArrowDownLeft size={16} />}
                    onClick={() => onQuickCreate('bank_receipt', bank.id)}
                    className="px-3"
                  >
                    Báo Có
                  </Button>
                  <Button
                    icon={<ArrowUpRight size={16} />}
                    onClick={() => onQuickCreate('bank_payment', bank.id)}
                    className="px-3"
                  >
                    Ủy nhiệm chi
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                icon={<BookOpen size={16} />}
                onClick={() => onOpenLedger(bank)}
                className="ml-auto px-3"
              >
                Sổ TGNH
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
