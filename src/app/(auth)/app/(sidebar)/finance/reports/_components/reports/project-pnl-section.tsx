'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Alert } from '@/components';
import { Button, SearchField, Select, TabState, Tag } from '@/components-remake';
import { getProjectPnlReport, getProjects } from '@/actions';
import { LedgerSummary } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, REPORT_VIEW_MODE_MAP } from '@/config/finance';
import type { ProjectPnlDrilldownMetric, ReportViewMode } from '@/types';
import { formatCurrency, getErrorMessage, includesSearchText } from '@/utils';
import { exportProjectPnlExcel } from '@/utils/finance/excel';
import {
  ProjectPnlDrilldownDrawer,
  type ProjectPnlDrilldownTarget,
} from './project-pnl-drilldown';
import { ProjectPnlTable } from './project-pnl-table';

interface ProjectPnlSectionProps {
  fromDate: string;
  toDate: string;
  reportViewMode: ReportViewMode;
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function ProjectPnlSection({
  fromDate,
  toDate,
  reportViewMode,
  refreshSignal = 0,
  onOpenVoucherDetail,
}: ProjectPnlSectionProps) {
  const [projectId, setProjectId] = useState('');
  const [search, setSearch] = useState('');
  const [drilldownTarget, setDrilldownTarget] = useState<ProjectPnlDrilldownTarget | null>(
    null,
  );

  const { data: projectsRes } = useQuery({
    queryKey: ['finance-projects-lookup'],
    queryFn: () => getProjects({ limit: 100 }).catch(() => null),
    staleTime: 60_000,
  });

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-project-pnl', fromDate, toDate, reportViewMode, projectId, refreshSignal],
    queryFn: () =>
      getProjectPnlReport({
        fromDate,
        toDate,
        reportViewMode,
        projectId: projectId ? Number(projectId) : undefined,
      }),
  });

  const rows = useMemo(() => {
    const raw = report?.rows || [];
    if (!search.trim()) return raw;
    return raw.filter(
      (r) =>
        includesSearchText(r.projectCode, search) ||
        includesSearchText(r.projectName, search) ||
        includesSearchText(r.customerName, search),
    );
  }, [report, search]);

  const totalNonDeductibleCost = useMemo(
    () => rows.reduce((sum, r) => sum + r.nonDeductibleCost, 0),
    [rows],
  );

  const projectOptions = useMemo(
    () => (projectsRes?.items || []).map((p) => ({ value: String(p.id), label: `${p.code} - ${p.name}` })),
    [projectsRes?.items],
  );

  const viewModeMeta = REPORT_VIEW_MODE_MAP[reportViewMode];

  const handleDrill = (targetProjectId: number, metric: ProjectPnlDrilldownMetric) =>
    setDrilldownTarget({ projectId: targetProjectId, metric });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <SearchField
          label="Tìm công trình"
          placeholder="Tìm mã công trình, tên công trình, khách hàng..."
          value={search}
          onChange={setSearch}
        />
        <div className="w-full md:w-72">
          <Select
            label="Công trình"
            value={projectId}
            onChange={setProjectId}
            options={projectOptions}
            clearLabel="Tất cả công trình"
            placeholder="Tất cả công trình"
            searchable
          />
        </div>
        <Tag tone={viewModeMeta ? FINANCE_BADGE_TONE_MAP[viewModeMeta.variant] : 'slate'}>
          {viewModeMeta?.shortLabel || reportViewMode}
        </Tag>
        {report && (
          <Button variant="outline" iconOnly="mobile" icon={<Download size={16} />} onClick={() => exportProjectPnlExcel(report)}>
            Xuất Excel P&amp;L
          </Button>
        )}
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải báo cáo Lãi/Lỗ công trình">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu lãi/lỗ công trình trong kỳ này."
      >
        {report && (
          <div className="space-y-3">
            <LedgerSummary
              className="md:grid-cols-3"
              items={[
                {
                  label: 'Tổng Doanh thu Công trình',
                  value: formatCurrency(report.totalRevenue),
                  valueClassName: 'text-primary',
                },
                {
                  label: 'Tổng Chi phí Trực tiếp & Xưởng',
                  value: formatCurrency(report.totalCost),
                  valueClassName: 'text-rose-700',
                },
                {
                  label: 'Tổng Lãi / Lỗ Gộp',
                  value: formatCurrency(report.totalGrossProfit),
                  className: 'col-span-2 border-primary/20 bg-primary/5 md:col-span-1',
                  labelClassName: 'font-semibold text-primary',
                  valueClassName: 'text-primary',
                },
              ]}
            />
            <p className="text-xs text-slate-500">
              Dự toán, chi phí chưa hạch toán và phần còn lại dự toán là số lũy kế, không theo bộ lọc ngày.
            </p>
            <ProjectPnlTable
              rows={rows}
              totalRevenue={report.totalRevenue}
              totalCost={report.totalCost}
              totalGrossProfit={report.totalGrossProfit}
              totalNonDeductibleCost={totalNonDeductibleCost}
              onDrill={handleDrill}
            />
          </div>
        )}
      </TabState>

      <ProjectPnlDrilldownDrawer
        target={drilldownTarget}
        fromDate={fromDate}
        toDate={toDate}
        reportViewMode={reportViewMode}
        refreshSignal={refreshSignal}
        onClose={() => setDrilldownTarget(null)}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
