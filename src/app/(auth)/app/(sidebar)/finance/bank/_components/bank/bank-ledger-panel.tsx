'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { Button, Select } from '@/components-remake';
import { getGeneralLedgerReport } from '@/actions/finance';
import { DateRangeFields, LedgerSummary } from '@/components/finance/shared';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { BankAccount } from '@/types';
import { exportGeneralLedgerExcel } from '@/utils/finance/excel';
import { getCurrentMonthDateRange } from '@/utils/finance';
import { BankLedgerTable } from './bank-ledger-table';

export interface BankLedgerPanelProps {
  banks: BankAccount[];
  selectedBankId: number | null;
  onSelectBankId: (bankId: number | null) => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function BankLedgerPanel({
  banks,
  selectedBankId,
  onSelectBankId,
  onOpenVoucherDetail,
}: BankLedgerPanelProps) {
  const [{ fromDate, toDate }, setDateRange] = useState(getCurrentMonthDateRange);
  const [exporting, setExporting] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) || null;
  const effectiveAccountId = selectedBank?.glAccountId;
  // API sổ cái bắt buộc đủ hai ngày; ô ngày trả chuỗi rỗng khi đang gõ dở
  const hasRange = Boolean(fromDate && toDate);

  const { data: report, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['finance', 'reports', 'bank-ledger', effectiveAccountId, selectedBankId, fromDate, toDate],
    queryFn: () =>
      getGeneralLedgerReport({
        accountId: effectiveAccountId || undefined,
        accountCode: effectiveAccountId ? undefined : '1121',
        bankAccountId: selectedBankId || undefined,
        fromDate,
        toDate,
      }),
    enabled: hasRange,
  });

  const handleExport = async () => {
    if (!report) return;
    setExporting(true);
    try {
      await exportGeneralLedgerExcel(report);
      showSuccessToast('Đã xuất Sổ Tiền gửi Ngân hàng (.xlsx)');
    } catch (err) {
      showErrorToast(err, 'Không thể xuất file Excel Sổ TGNH');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="md:w-72">
            <Select
              label="Lọc theo TK Ngân hàng"
              value={selectedBankId ? String(selectedBankId) : ''}
              menuMinWidth={360}
              options={[
                { value: '', label: 'Tất cả TK 1121' },
                ...banks.map((b) => ({
                  value: String(b.id),
                  label: `${b.bankCode} - ${b.accountNumber} (${b.bankName})`,
                })),
              ]}
              onChange={(value) => onSelectBankId(value ? Number(value) : null)}
            />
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
            disabled={!hasRange}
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
            Xuất Excel TGNH
          </Button>
        </div>
      </div>

      {report && (
        <LedgerSummary
          className="md:grid-cols-4"
          items={[
            {
              label: 'Số dư đầu kỳ (Nợ)',
              value: formatCurrency(report.openingDebit - report.openingCredit),
            },
            {
              label: 'Tổng Thu (Phát sinh Nợ)',
              value: `+${formatCurrency(report.periodDebit)}`,
              valueClassName: 'text-emerald-700',
            },
            {
              label: 'Tổng Chi (Phát sinh Có)',
              value: `-${formatCurrency(report.periodCredit)}`,
              valueClassName: 'text-rose-600',
            },
            {
              label: 'Số dư cuối kỳ',
              value: formatCurrency(report.closingDebit - report.closingCredit),
              className: 'border-primary/20 bg-primary/5',
              labelClassName: 'font-semibold text-primary',
              valueClassName: 'text-primary',
            },
          ]}
        />
      )}

      <BankLedgerTable
        report={report}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
