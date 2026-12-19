'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Eye, History, Trash2 } from 'lucide-react';
import { Button, Select, TabState } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { getClosingPeriods } from '@/actions';
import { useCan } from '@/hooks';
import type { ClosingPeriodSummary } from '@/types';
import { cn, formatCurrency } from '@/utils';
import {
  ClosingPeriodDetailDrawer,
  ClosingPeriodStatusTag,
  fmtPeriodDateTime,
  formatPeriodTitle,
} from './closing-period-detail-drawer';
import { ClosingPeriodVoidDialog } from './closing-period-void-dialog';

interface ClosingPeriodsTableProps {
  defaultYear?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
  onClosingVoided?: () => void;
}

const COLS = ['w-[12%]', 'w-[12%]', 'w-[18%]', 'w-[13%]', 'w-[11%]', 'w-[13%]', 'w-[7%]', ''];
const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);

const rowKey = (row: ClosingPeriodSummary, idx: number) =>
  `${row.year}-${row.month}-${row.status}-${row.postedAt ?? idx}`;

/** Lịch sử các kỳ đã kết chuyển theo năm, hỗ trợ xem chi tiết chứng từ và hủy kết chuyển kỳ */
export function ClosingPeriodsTable({
  defaultYear,
  onOpenVoucherDetail,
  onClosingVoided,
}: ClosingPeriodsTableProps) {
  const { can } = useCan();
  const canRead = can('finance_statutory:read');
  const currentYear = dayjs().year();
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear ?? currentYear);
  const [detailTarget, setDetailTarget] = useState<{ year: number; month: number } | null>(null);
  const [voidTarget, setVoidTarget] = useState<ClosingPeriodSummary | null>(null);

  const yearOptions = useMemo(() => {
    const years = Array.from(new Set([currentYear - 1, currentYear, currentYear + 1, selectedYear])).sort(
      (a, b) => a - b,
    );
    return years.map((y) => ({ value: String(y), label: `Năm ${y}` }));
  }, [currentYear, selectedYear]);

  const periodsQuery = useQuery({
    queryKey: ['finance', 'closing', 'periods', selectedYear],
    queryFn: () => getClosingPeriods({ year: selectedYear }),
    enabled: canRead,
  });

  const periods = periodsQuery.data ?? [];

  if (!canRead) return null;

  return (
    <section className="space-y-3" aria-label="Lịch sử kết chuyển theo năm">
      <div className="flex flex-col gap-2 rounded-block border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <History size={16} className="shrink-0 text-primary" />
          <h3 className="font-heading text-sm font-semibold text-slate-800">Lịch sử kết chuyển theo năm</h3>
        </div>
        <div className="w-full sm:w-40">
          <Select
            label="Năm lịch sử kết chuyển"
            labelClassName="sr-only"
            value={String(selectedYear)}
            onChange={(v) => setSelectedYear(Number(v))}
            options={yearOptions}
          />
        </div>
      </div>

      <TabState
        loading={periodsQuery.isLoading}
        error={periodsQuery.isError}
        onRetry={() => void periodsQuery.refetch()}
        empty={!periodsQuery.isLoading && !periodsQuery.isError && periods.length === 0}
        emptyText="Chưa có kỳ nào được kết chuyển trong năm này"
      >
        <LedgerTable caption="Lịch sử kết chuyển theo năm" cols={COLS} tableClassName="min-w-220" className="hidden lg:block">
          <thead className={LEDGER_CLASS.head}>
            <tr>
              <th className={LEDGER_CLASS.th}>Kỳ</th>
              <th className={LEDGER_CLASS.th}>Trạng thái</th>
              <th className={LEDGER_CLASS.th}>Thực hiện</th>
              <th className={NUM_TH}>LN trước thuế</th>
              <th className={NUM_TH}>Thuế TNDN</th>
              <th className={NUM_TH}>LN sau thuế</th>
              <th className={NUM_TH}>Số CT</th>
              <th className={cn(LEDGER_CLASS.th, 'text-right')}>Thao tác</th>
            </tr>
          </thead>
          <tbody className={LEDGER_CLASS.body}>
            {periods.map((row, idx) => (
              <tr key={rowKey(row, idx)} className={LEDGER_CLASS.row}>
                <td className={cn(LEDGER_CLASS.td, 'font-medium text-slate-900')}>
                  {formatPeriodTitle(row.year, row.month)}
                </td>
                <td className={LEDGER_CLASS.td}>
                  <ClosingPeriodStatusTag status={row.status} />
                </td>
                <td className={LEDGER_CLASS.td}>
                  <p className="truncate text-slate-800" title={row.postedByName ?? undefined}>
                    {row.postedByName || '—'}
                  </p>
                  <p className="text-xs text-slate-500">{fmtPeriodDateTime(row.postedAt)}</p>
                </td>
                <td className={NUM_TD}>{formatCurrency(row.profitBeforeTax)}</td>
                <td className={NUM_TD}>{formatCurrency(row.citExpense)}</td>
                <td
                  className={cn(
                    NUM_TD,
                    'font-semibold',
                    row.netProfitAfterTax < 0 ? 'text-rose-700' : 'text-slate-900',
                  )}
                >
                  {formatCurrency(row.netProfitAfterTax)}
                </td>
                <td className={NUM_TD}>{row.voucherCount}</td>
                <td className={cn(LEDGER_CLASS.td, 'text-right')}>
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      icon={<Eye size={15} />}
                      onClick={() => setDetailTarget({ year: row.year, month: row.month })}
                    >
                      Xem chứng từ
                    </Button>
                    {row._can?.void === true && (
                      <Button variant="danger" icon={<Trash2 size={15} />} onClick={() => setVoidTarget(row)}>
                        Hủy kỳ
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </LedgerTable>

        <ul className="space-y-2 lg:hidden">
          {periods.map((row, idx) => (
            <li
              key={rowKey(row, idx)}
              className="space-y-3 rounded-block border border-slate-200/80 bg-white p-3.5 text-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-heading font-semibold text-slate-900">{formatPeriodTitle(row.year, row.month)}</p>
                  <p className="text-xs text-slate-500">
                    {[row.postedByName, row.postedAt ? fmtPeriodDateTime(row.postedAt) : null].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <ClosingPeriodStatusTag status={row.status} />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2 text-xs">
                <div>
                  <dt className="text-slate-500">LN trước thuế</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatCurrency(row.profitBeforeTax)}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="text-slate-500">Thuế TNDN</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">
                    {formatCurrency(row.citExpense)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">LN sau thuế</dt>
                  <dd
                    className={cn(
                      'font-mono font-semibold tabular-nums',
                      row.netProfitAfterTax < 0 ? 'text-rose-700' : 'text-slate-900',
                    )}
                  >
                    {formatCurrency(row.netProfitAfterTax)}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="text-slate-500">Số chứng từ</dt>
                  <dd className="font-mono font-medium tabular-nums text-slate-900">{row.voucherCount}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2">
                <Button
                  variant="outline"
                  className="min-h-11 flex-1"
                  icon={<Eye size={16} />}
                  onClick={() => setDetailTarget({ year: row.year, month: row.month })}
                >
                  Xem chứng từ
                </Button>
                {row._can?.void === true && (
                  <Button
                    variant="danger"
                    className="min-h-11 flex-1"
                    icon={<Trash2 size={16} />}
                    onClick={() => setVoidTarget(row)}
                  >
                    Hủy kỳ
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </TabState>

      <ClosingPeriodDetailDrawer
        target={detailTarget}
        enabled={canRead}
        onClose={() => setDetailTarget(null)}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />

      <ClosingPeriodVoidDialog
        target={voidTarget}
        onClose={() => setVoidTarget(null)}
        onVoided={onClosingVoided}
      />
    </section>
  );
}
