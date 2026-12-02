'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Download } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Select, TabState } from '@/components-remake';
import { getVatLedgerReport } from '@/actions';
import { LedgerSummary } from '@/components/finance/shared';
import { formatCurrency, getErrorMessage } from '@/utils';
import { exportVatLedgerExcel } from '@/utils/finance/excel';
import { QUARTER_OPTIONS, TAX_MONTH_OPTIONS, VAT_LEDGER_VIEW_OPTIONS } from './tax.constants';
import { VatLedgerTable } from './vat-ledger-table';

interface VatLedgerSectionProps {
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function VatLedgerSection({
  refreshSignal = 0,
  onOpenVoucherDetail,
}: VatLedgerSectionProps) {
  const now = dayjs();
  const [year, setYear] = useState<number>(now.year());
  const [periodKind, setPeriodKind] = useState<'month' | 'quarter'>('month');
  const [month, setMonth] = useState<number>(now.month() + 1);
  const [quarter, setQuarter] = useState<number>(Math.floor(now.month() / 3) + 1);
  const [ledgerView, setLedgerView] = useState<'input' | 'output'>('input');

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-vat-ledger', year, periodKind, month, quarter, refreshSignal],
    queryFn: () =>
      getVatLedgerReport({
        year,
        month: periodKind === 'month' ? month : undefined,
        quarter: periodKind === 'quarter' ? quarter : undefined,
      }),
  });

  const yearOptions = [now.year() - 1, now.year(), now.year() + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-36">
          <Select label="Năm" value={String(year)} onChange={(v) => setYear(Number(v))} options={yearOptions} />
        </div>
        <div className="w-36">
          <Select
            label="Kỳ kê khai"
            value={periodKind}
            onChange={(v) => setPeriodKind(v as 'month' | 'quarter')}
            options={VAT_LEDGER_VIEW_OPTIONS}
          />
        </div>
        {periodKind === 'month' ? (
          <div className="w-40">
            <Select label="Tháng" value={String(month)} onChange={(v) => setMonth(Number(v))} options={TAX_MONTH_OPTIONS} />
          </div>
        ) : (
          <div className="w-48">
            <Select label="Quý" value={String(quarter)} onChange={(v) => setQuarter(Number(v))} options={QUARTER_OPTIONS} />
          </div>
        )}
        {report && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportVatLedgerExcel(report)}>
            Xuất Excel Bảng kê (3 Sheets)
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải bảng kê thuế GTGT">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu bảng kê GTGT trong kỳ này."
      >
        {report && (
          <div className="space-y-3">
            <LedgerSummary
              className="md:grid-cols-2 xl:grid-cols-4"
              items={[
                {
                  label: 'GTGT Đầu vào được khấu trừ',
                  value: formatCurrency(report.deductibleInputVat),
                  valueClassName: 'text-sky-700',
                },
                {
                  label: 'GTGT Đầu vào không ĐK khấu trừ',
                  value: formatCurrency(report.nonDeductibleInputVat),
                  valueClassName: 'text-amber-700',
                },
                {
                  label: 'GTGT Đầu ra phải kê khai',
                  value: formatCurrency(report.totalOutputVat),
                  valueClassName: 'text-emerald-700',
                },
                {
                  label: report.netVatPayable > 0 ? 'Thuế GTGT phải nộp trong kỳ' : 'Còn được khấu trừ chuyển kỳ sau',
                  value: formatCurrency(report.netVatPayable > 0 ? report.netVatPayable : report.vatCarriedForward),
                  className: 'border-primary/20 bg-primary/5',
                  labelClassName: 'font-semibold text-primary',
                  valueClassName: 'text-primary',
                },
              ]}
            />

            <VatLedgerTable
              ledgerView={ledgerView}
              report={report}
              onChangeView={setLedgerView}
              onOpenVoucherDetail={onOpenVoucherDetail}
            />
          </div>
        )}
      </TabState>
    </div>
  );
}
