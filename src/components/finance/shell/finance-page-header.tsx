'use client';

import React from 'react';
import { useIsFetching } from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import { Button, PageHeading, Tag } from '@/components-remake';
import { ACCOUNTING_REGIME_MAP, FINANCE_PAGE_META } from '@/config/finance';
import { useCan } from '@/hooks';
import { useFinanceSetting } from '@/hooks/finance';
import type { FinancePageKey } from '@/types';
import { useFinanceShell } from './finance-shell-context';
import { FINANCE_CREATE_ACTION_MAP, type FinanceCreateVoucherType } from './page-header.constants';

interface FinancePageHeaderProps {
  page: FinancePageKey;
  /** Nút tạo chứng từ của trang; chỉ hiện khi có quyền `finance_voucher:create` */
  createActions?: readonly FinanceCreateVoucherType[];
}

export function FinancePageHeader({ page, createActions = [] }: FinancePageHeaderProps) {
  const canCreateVoucher = useCan().can('finance_voucher:create');
  const { refreshAll, openCreateVoucher } = useFinanceShell();
  const setting = useFinanceSetting();
  const refreshing = useIsFetching({ queryKey: ['finance'] }) > 0;

  const meta = FINANCE_PAGE_META[page];
  const regimeMeta =
    ACCOUNTING_REGIME_MAP[setting?.accountingRegime || 'tt99'] ?? ACCOUNTING_REGIME_MAP.tt99;

  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <PageHeading title={meta.title} description={meta.description} className="mb-2" />
        <Tag tone="teal">{regimeMeta.shortLabel || regimeMeta.label}</Tag>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {canCreateVoucher &&
          createActions.map((voucherType) => {
            const action = FINANCE_CREATE_ACTION_MAP[voucherType];
            return (
              <Button
                key={voucherType}
                variant={action.variant}
                icon={<Plus size={16} />}
                onClick={() => openCreateVoucher({ mode: action.mode, voucherType })}
              >
                {action.label}
              </Button>
            );
          })}
        <Button
          variant="outline"
          iconOnly="mobile"
          icon={<RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />}
          onClick={() => refreshAll()}
        >
          Làm mới
        </Button>
      </div>
    </div>
  );
}
