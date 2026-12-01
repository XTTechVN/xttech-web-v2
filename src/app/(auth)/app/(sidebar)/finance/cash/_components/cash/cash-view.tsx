'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { Button, Tabs, Tag } from '@/components-remake';
import { getCashbookReport } from '@/actions/finance';
import { useFinanceSubTab } from '@/hooks/finance';
import { formatCurrency } from '@/utils/currency';
import type { VoucherSummary } from '@/types';
import { getCurrentMonthDateRange } from '@/utils/finance';
import { CASH_SUB_TABS } from './cash.constants';
import { CashCountPanel } from './cash-count-panel';
import { CashVouchersPanel } from './cash-vouchers-panel';
import { CashbookLedgerPanel } from './cashbook-ledger-panel';

export interface CashViewProps {
  onEditVoucher: (voucher: VoucherSummary) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
  onVoidVoucher: (voucher: VoucherSummary) => void;
}

export function CashView({
  onEditVoucher,
  onOpenVoucherDetail,
  onVoidVoucher,
}: CashViewProps) {
  const [subTab, setSubTab] = useFinanceSubTab(
    CASH_SUB_TABS.map((t) => t.value),
    'vouchers',
  );
  const defaultRange = getCurrentMonthDateRange();

  const { data: cashbookSummary } = useQuery({
    queryKey: ['finance', 'reports', 'cashbook', defaultRange.fromDate, defaultRange.toDate],
    queryFn: () =>
      getCashbookReport({
        fromDate: defaultRange.fromDate,
        toDate: defaultRange.toDate,
      }),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:flex md:flex-wrap md:items-end md:gap-x-8">
          <div className="col-span-2">
            <dt className="text-xs text-slate-500">Số dư Quỹ hiện tại (Đã ghi sổ)</dt>
            <dd className="font-mono text-xl font-bold tabular-nums text-primary">
              {formatCurrency(cashbookSummary?.closingBalance ?? 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Thu trong tháng</dt>
            <dd className="font-mono text-sm font-bold tabular-nums text-emerald-700">
              +{formatCurrency(cashbookSummary?.totalReceipt ?? 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Chi trong tháng</dt>
            <dd className="font-mono text-sm font-bold tabular-nums text-rose-600">
              -{formatCurrency(cashbookSummary?.totalPayment ?? 0)}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          {cashbookSummary && cashbookSummary.pendingDraftCount > 0 && (
            <Tag tone="amber">
              {`${cashbookSummary.pendingDraftCount} nháp chờ ghi sổ (${formatCurrency(cashbookSummary.pendingDraftAmount)})`}
            </Tag>
          )}
          <Button variant="outline" icon={<BookOpen size={16} />} onClick={() => setSubTab('cashbook')}>
            Sổ Quỹ S07-DN
          </Button>
        </div>
      </div>

      <Tabs
        label="Mục của Tiền mặt"
        tabs={CASH_SUB_TABS}
        value={subTab}
        onChange={setSubTab}
        className="px-0"
      />

      {subTab === 'vouchers' && (
        <CashVouchersPanel
          onEditVoucher={onEditVoucher}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onVoidVoucher={onVoidVoucher}
        />
      )}
      {subTab === 'cashbook' && (
        <CashbookLedgerPanel onOpenVoucherDetail={onOpenVoucherDetail} />
      )}
      {subTab === 'cash_counts' && (
        <CashCountPanel
          currentBookBalance={cashbookSummary?.closingBalance ?? 0}
          onOpenVoucherDetail={onOpenVoucherDetail}
        />
      )}
    </div>
  );
}
