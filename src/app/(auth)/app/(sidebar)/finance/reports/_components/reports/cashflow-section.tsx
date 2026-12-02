'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Select, TabState } from '@/components-remake';
import { getCashflowReport } from '@/actions';
import { LEDGER_CLASS, LedgerSummary, LedgerTable } from '@/components/finance/shared';
import { cn, formatCurrency, getErrorMessage } from '@/utils';
import { exportCashflowExcel } from './reports-export';
import { CASHFLOW_GRANULARITY_OPTIONS } from './reports.constants';

// Kỳ, Thu TM, Thu NH, Tổng Thu, Chi TM, Chi NH, Tổng Chi, Thuần, Lũy kế
const COLS = ['w-[8%]', ...Array<string>(8).fill('w-[11.5%]')];

interface CashflowSectionProps {
  fromDate: string;
  toDate: string;
  refreshSignal?: number;
}

export function CashflowSection({
  fromDate,
  toDate,
  refreshSignal = 0,
}: CashflowSectionProps) {
  const { th, td, num } = LEDGER_CLASS;
  const [granularity, setGranularity] = useState<'month' | 'day'>('month');

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-cashflow', fromDate, toDate, granularity, refreshSignal],
    queryFn: () =>
      getCashflowReport({
        fromDate,
        toDate,
        granularity,
      }),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-44">
          <Select
            label="Cách xem"
            value={granularity}
            onChange={(v) => setGranularity(v as 'month' | 'day')}
            options={CASHFLOW_GRANULARITY_OPTIONS}
          />
        </div>
        {report && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportCashflowExcel(report)}>
            Xuất Excel Dòng tiền
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải báo cáo Lưu chuyển dòng tiền">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu dòng tiền trong khoảng thời gian này."
      >
        {report && (
          <div className="space-y-3">
            <LedgerSummary
              className="md:grid-cols-3"
              items={[
                {
                  label: 'Tổng Dòng tiền Thu vào',
                  value: formatCurrency(report.totalIn),
                  valueClassName: 'text-emerald-700',
                },
                {
                  label: 'Tổng Dòng tiền Chi ra',
                  value: formatCurrency(report.totalOut),
                  valueClassName: 'text-rose-700',
                },
                {
                  label: 'Lưu chuyển Tiền thuần',
                  value: formatCurrency(report.netCashflow),
                  className: 'col-span-2 border-primary/20 bg-primary/5 md:col-span-1',
                  labelClassName: 'font-semibold text-primary',
                  valueClassName: 'text-primary',
                },
              ]}
            />

            {report.series.length > 0 && (
              <div className="rounded-block border border-slate-200/80 bg-white p-4">
                <div className="mb-3 text-sm font-semibold text-slate-700">Biểu đồ Lưu chuyển Tiền Thu / Chi theo kỳ</div>
                <div className="h-64 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <BarChart data={report.series}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        tickFormatter={(val: number) => (val >= 1_000_000 ? `${(val / 1_000_000).toFixed(0)}tr` : String(val))}
                      />
                      <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                      <Legend />
                      <Bar dataKey="totalIn" name="Tổng Thu" fill="#045863" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="totalOut" name="Tổng Chi" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <LedgerTable caption="Lưu chuyển dòng tiền theo kỳ" cols={COLS} tableClassName="min-w-[74rem]">
              <thead className={LEDGER_CLASS.head}>
                <tr>
                  <th scope="col" className={th}>Kỳ</th>
                  <th scope="col" className={cn(th, 'text-right')}>Thu TM</th>
                  <th scope="col" className={cn(th, 'text-right')}>Thu NH</th>
                  <th scope="col" className={cn(th, 'text-right')}>Tổng Thu</th>
                  <th scope="col" className={cn(th, 'text-right')}>Chi TM</th>
                  <th scope="col" className={cn(th, 'text-right')}>Chi NH</th>
                  <th scope="col" className={cn(th, 'text-right')}>Tổng Chi</th>
                  <th scope="col" className={cn(th, 'text-right')}>Thuần</th>
                  <th scope="col" className={cn(th, 'text-right')}>Lũy kế</th>
                </tr>
              </thead>
              <tbody className={LEDGER_CLASS.body}>
                {report.series.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      Chưa có dữ liệu dòng tiền trong khoảng thời gian này.
                    </td>
                  </tr>
                ) : (
                  report.series.map((item) => (
                    <tr key={item.periodKey} className={LEDGER_CLASS.row}>
                      <td className={cn(td, 'whitespace-nowrap font-semibold text-slate-900')}>{item.periodLabel}</td>
                      <td className={cn(td, num)}>{formatCurrency(item.cashIn)}</td>
                      <td className={cn(td, num)}>{formatCurrency(item.bankIn)}</td>
                      <td className={cn(td, num, 'font-semibold text-emerald-700')}>{formatCurrency(item.totalIn)}</td>
                      <td className={cn(td, num)}>{formatCurrency(item.cashOut)}</td>
                      <td className={cn(td, num)}>{formatCurrency(item.bankOut)}</td>
                      <td className={cn(td, num, 'font-semibold text-rose-700')}>{formatCurrency(item.totalOut)}</td>
                      <td className={cn(td, num, 'font-bold')}>{formatCurrency(item.netCashflow)}</td>
                      <td className={cn(td, num, 'font-bold text-primary')}>{formatCurrency(item.cumulativeBalance)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className={LEDGER_CLASS.foot}>
                <tr>
                  <td colSpan={3} className={cn(th, 'text-right')}>TỔNG CỘNG</td>
                  <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalIn)}</td>
                  <td colSpan={2} />
                  <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.totalOut)}</td>
                  <td className={cn(th, num, 'font-bold')}>{formatCurrency(report.netCashflow)}</td>
                  <td />
                </tr>
              </tfoot>
            </LedgerTable>
          </div>
        )}
      </TabState>
    </div>
  );
}
