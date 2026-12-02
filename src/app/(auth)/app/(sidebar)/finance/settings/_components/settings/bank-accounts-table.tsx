'use client';

import React, { useMemo } from 'react';
import { Building2, Edit3, Trash2 } from 'lucide-react';
import { Button, DataTable, IconAction, TabState, Tag, type Column } from '@/components-remake';
import { useCan } from '@/hooks';
import type { BankAccount } from '@/types';
import { MONEY_COL } from '@/components/finance/shared';
import { formatCurrency } from '@/utils';

interface BankAccountsTableProps {
  bankAccounts: BankAccount[];
  onEditBankAccount: (bank: BankAccount) => void;
  onDeleteBankAccount: (bank: BankAccount) => void;
}

function StatusTag({ bank }: { bank: BankAccount }) {
  return <Tag tone={bank.isActive ? 'green' : 'slate'}>{bank.isActive ? 'Đang dùng' : 'Ngưng'}</Tag>;
}

export function BankAccountsTable({
  bankAccounts,
  onEditBankAccount,
  onDeleteBankAccount,
}: BankAccountsTableProps) {
  const canManage = useCan().can('finance_setting:manage');
  const { totalOpeningBalance, totalCurrentBalance } = useMemo(
    () =>
      bankAccounts.reduce(
        (acc, b) => ({
          totalOpeningBalance: acc.totalOpeningBalance + b.openingBalance,
          totalCurrentBalance: acc.totalCurrentBalance + b.currentBalance,
        }),
        { totalOpeningBalance: 0, totalCurrentBalance: 0 },
      ),
    [bankAccounts],
  );

  const columns: Column<BankAccount>[] = [
    {
      key: 'account',
      header: 'Mã / Số tài khoản',
      colClassName: 'w-[16%]',
      className: 'whitespace-nowrap',
      render: (b) => (
        <div className="flex flex-col">
          <span className="font-mono font-bold text-primary">{b.code}</span>
          <span className="font-mono text-slate-900">{b.accountNumber}</span>
        </div>
      ),
    },
    {
      key: 'bank',
      header: 'Ngân hàng & Chủ TK',
      render: (b) => (
        <div className="flex flex-col">
          <span className="truncate font-semibold text-slate-900">
            {b.bankCode} - {b.bankName}
          </span>
          <span className="truncate text-xs text-slate-500">
            {b.accountHolder}
            {b.branchName ? ` • ${b.branchName}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'gl',
      header: 'TK Kế toán',
      colClassName: 'w-[9%]',
      className: 'px-2 font-mono',
      render: (b) => b.glAccountCode || b.glAccountId,
    },
    {
      key: 'opening',
      header: 'Số dư đầu kỳ',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (b) => formatCurrency(b.openingBalance),
    },
    {
      key: 'current',
      header: 'Số dư hiện tại',
      colClassName: 'w-[14%]',
      className: MONEY_COL,
      render: (b) => <span className="font-bold text-primary">{formatCurrency(b.currentBalance)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      colClassName: 'w-[10%]',
      className: 'px-2 text-center',
      render: (b) => <StatusTag bank={b} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[9%]',
      className: 'px-2 text-right',
      render: (b) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canManage && (
            <>
              <IconAction label="Sửa tài khoản ngân hàng" onClick={() => onEditBankAccount(b)}>
                <Edit3 size={16} />
              </IconAction>
              <IconAction label="Xóa tài khoản ngân hàng" danger onClick={() => onDeleteBankAccount(b)}>
                <Trash2 size={16} />
              </IconAction>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-2">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Building2 size={15} className="text-primary" />
        Danh mục Tài khoản Ngân hàng ({bankAccounts.length})
      </h4>
      <TabState
        loading={false}
        empty={bankAccounts.length === 0}
        emptyText="Chưa có tài khoản ngân hàng nào phù hợp bộ lọc."
      >
        <DataTable
          caption="Danh mục tài khoản ngân hàng"
          rows={bankAccounts}
          rowKey={(b) => b.id}
          columns={columns}
          tableClassName="min-w-[66rem]"
          card={(b) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-sm font-bold text-primary">{b.code}</span>
                <StatusTag bank={b} />
              </div>
              <div className="font-mono text-sm text-slate-900">{b.accountNumber}</div>
              <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">
                {b.bankCode} - {b.bankName}
              </div>
              <div className="text-xs text-slate-500">
                {b.accountHolder}
                {b.branchName ? ` • ${b.branchName}` : ''} • TK {b.glAccountCode || b.glAccountId}
              </div>
              <dl className="flex flex-col gap-0.5 border-t border-slate-100 pt-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Số dư đầu kỳ</dt>
                  <dd className="font-mono tabular-nums text-slate-700">{formatCurrency(b.openingBalance)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Số dư hiện tại</dt>
                  <dd className="font-mono font-bold tabular-nums text-primary">{formatCurrency(b.currentBalance)}</dd>
                </div>
              </dl>
            </div>
          )}
          cardActions={
            canManage
              ? (b) => (
                  <>
                    <Button variant="outline" icon={<Edit3 size={16} />} onClick={() => onEditBankAccount(b)}>
                      Sửa
                    </Button>
                    <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => onDeleteBankAccount(b)}>
                      Xóa
                    </Button>
                  </>
                )
              : undefined
          }
          footer={{
            cells: {
              bank: <div className="text-right uppercase">Tổng số dư ngân hàng</div>,
              opening: formatCurrency(totalOpeningBalance),
              current: formatCurrency(totalCurrentBalance),
            },
            card: (
              <dl className="flex flex-col gap-1">
                <dt className="text-xs uppercase">Tổng số dư ngân hàng</dt>
                <dd className="flex justify-between gap-2">
                  <span>Đầu kỳ</span>
                  <span className="font-mono tabular-nums">{formatCurrency(totalOpeningBalance)}</span>
                </dd>
                <dd className="flex justify-between gap-2">
                  <span>Hiện tại</span>
                  <span className="font-mono tabular-nums">{formatCurrency(totalCurrentBalance)}</span>
                </dd>
              </dl>
            ),
          }}
        />
      </TabState>
    </div>
  );
}
