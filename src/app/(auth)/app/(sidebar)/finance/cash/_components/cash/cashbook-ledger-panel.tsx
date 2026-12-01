'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { getCashbookReport } from '@/actions/finance';
import { DateRangeFields, LedgerSummary } from '@/components/finance/shared';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import { exportCashbookExcel } from '@/utils/finance/excel';
import { getCurrentMonthDateRange } from '@/utils/finance';
import { CashbookLedgerTable } from './cashbook-ledger-table';

export interface CashbookLedgerPanelProps {
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function CashbookLedgerPanel({
  onOpenVoucherDetail,
}: CashbookLedgerPanelProps) {
  const [{ fromDate, toDate }, setDateRange] = useState(getCurrentMonthDateRange);
  const [exporting, setExporting] = useState(false);

  const { data: report, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['finance', 'reports', 'cashbook', fromDate, toDate],
    queryFn: () => getCashbookReport({ fromDate, toDate }),
  });

  const handleExport = async () => {
    if (!report) return;
    setExporting(true);
    try {
      await exportCashbookExcel(report);
      showSuccessToast('Đã xuất Sổ quỹ tiền mặt S07-DN (.xlsx)');
    } catch (err) {
      showErrorToast(err, 'Không thể xuất file Excel Sổ quỹ');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 md:h-10">
            <span>Sổ Quỹ Tiền mặt (Mẫu S07-DN)</span>
            <Tag tone="teal">TK 1111</Tag>
          </div>
          <DateRangeFields
            fromDate={fromDate}
            toDate={toDate}
            onChange={setDateRange}
            className="md:w-80"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            loading={isFetching}
            icon={<RefreshCw size={16} />}
            onClick={() => refetch()}
            className="flex-1 md:flex-none"
          >
            Xem sổ
          </Button>
          <Button
            disabled={!report}
            loading={exporting}
            icon={<FileSpreadsheet size={16} />}
            onClick={handleExport}
            className="flex-1 md:flex-none"
          >
            Xuất Excel S07-DN
          </Button>
        </div>
      </div>

      {report && (
        <LedgerSummary
          className="md:grid-cols-3 xl:grid-cols-5"
          items={[
            { label: 'Tồn đầu kỳ', value: formatCurrency(report.openingBalance) },
            {
              label: 'Tổng Thu trong kỳ',
              value: `+${formatCurrency(report.totalReceipt)}`,
              valueClassName: 'text-emerald-700',
            },
            {
              label: 'Tổng Chi trong kỳ',
              value: `-${formatCurrency(report.totalPayment)}`,
              valueClassName: 'text-rose-600',
            },
            {
              label: 'Tồn cuối kỳ (TK 1111)',
              value: formatCurrency(report.closingBalance),
              className: 'border-primary/20 bg-primary/5',
              labelClassName: 'font-semibold text-primary',
              valueClassName: 'text-primary',
            },
            {
              label: `Nháp chờ ghi sổ (${report.pendingDraftCount} phiếu)`,
              value: formatCurrency(report.pendingDraftAmount),
              className: 'col-span-2 border-amber-200 bg-amber-50/70 md:col-span-1',
              labelClassName: 'text-amber-800',
              valueClassName: 'text-amber-700',
            },
          ]}
        />
      )}

      <CashbookLedgerTable
        report={report}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
