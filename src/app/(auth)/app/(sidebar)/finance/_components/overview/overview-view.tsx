'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Landmark } from 'lucide-react';
import { Button, TabState, Tag } from '@/components-remake';
import { getFinanceDashboard, getStatutoryPeriodOverview } from '@/actions/finance';
import { DateRangeFields } from '@/components/finance/shared';
import { FINANCE_PAGE_META } from '@/config/finance';
import { usePageTransition } from '@/contexts';
import { getCurrentMonthDateRange } from '@/utils/finance';
import { OverviewKpiGrid } from './overview-kpi-grid';
import { OverviewCashflowChart } from './overview-cashflow-chart';
import { OverviewQueuesPanel } from './overview-queues-panel';

export interface OverviewViewProps {
  canViewStatutoryTax?: boolean;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function OverviewView({
  canViewStatutoryTax = false,
  onOpenVoucherDetail,
}: OverviewViewProps) {
  const { navigateTo } = usePageTransition();
  const [dateRange, setDateRange] = useState(getCurrentMonthDateRange);
  const { fromDate, toDate } = dateRange;
  const now = dayjs();
  const currentQuarter = Math.ceil((now.month() + 1) / 3);

  const { data: dashboard, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'dashboard', fromDate, toDate],
    queryFn: () => getFinanceDashboard({ fromDate, toDate }),
  });

  const { data: statutoryOverview } = useQuery({
    queryKey: ['finance', 'statutory', 'overview', now.year(), 'quarter', currentQuarter],
    queryFn: () =>
      getStatutoryPeriodOverview({
        taxYear: now.year(),
        periodType: 'quarter',
        periodIndex: currentQuarter,
      }),
    enabled: canViewStatutoryTax,
    staleTime: 60_000,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Tag tone="teal">Sổ Tài chính hợp nhất</Tag>
        <DateRangeFields
          fromDate={fromDate}
          toDate={toDate}
          onChange={setDateRange}
          className="md:w-96"
        />
      </div>

      {canViewStatutoryTax && statutoryOverview && (
        <div className="flex flex-col justify-between gap-3 rounded-block border border-primary/20 bg-primary/5 p-3.5 text-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Landmark size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900">
                Nhắc hạn Kê khai Thuế Quý {currentQuarter}/{now.year()}
              </div>
              <div className="text-slate-600 mt-0.5">
                Chưa đối chiếu: <strong>{statutoryOverview.unreconciledCount}</strong> hồ sơ • Lỗi thời:{' '}
                <strong>{statutoryOverview.staleCount}</strong> hồ sơ • Hạn nộp:{' '}
                <span className="font-mono font-semibold text-primary">
                  {statutoryOverview.checklist[0]?.deadlineDate || 'Theo quy định'}
                </span>
              </div>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigateTo(FINANCE_PAGE_META.statutory.path)}>
            Mở BCTC & Thuế
          </Button>
        </div>
      )}

      <TabState
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        empty={!dashboard}
        emptyText="Chưa có dữ liệu tổng quan trong kỳ đã chọn."
      >
        {dashboard && (
          <div className="space-y-4">
            <OverviewKpiGrid dashboard={dashboard} />
            <OverviewCashflowChart series={dashboard.cashflowSeries} />
            <OverviewQueuesPanel dashboard={dashboard} onOpenVoucherDetail={onOpenVoucherDetail} />
          </div>
        )}
      </TabState>
    </div>
  );
}
