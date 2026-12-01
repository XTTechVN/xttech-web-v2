'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, CircleCheck, ClipboardList, FileSpreadsheet, Hourglass } from 'lucide-react';
import toast from 'react-hot-toast';
import { exportStaffTaskMonthlyReport, getStaffTaskMonthlyReport } from '@/actions';
import { Button, FilterDrawer, MonthStepper, StatGrid, TabState, type FilterGroup } from '@/components-remake';
import { useCan, useDepartmentOptions } from '@/hooks';
import type { StaffTaskMonthlyReportParams } from '@/types';
import { currentMonth, showErrorToast } from '@/utils';
import { formatGeneratedAt, isReportMonth } from './format';
import { ReportList } from './list';
import { ReportRates } from './rates';

export default function ReportTable() {
  const { can } = useCan();
  const [month, setMonth] = useState(currentMonth);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const departmentId = filters.department ? Number(filters.department) : undefined;

  const canFilter = can('department:read');
  const departments = useDepartmentOptions(canFilter);
  const groups: FilterGroup[] = [
    { key: 'department', label: 'Phòng ban', options: departments.map((d) => ({ value: String(d.id), label: d.name })) },
  ];

  // Số liệu tính tại thời điểm xem nên mở lại trang là tải mới
  const report = useQuery({
    queryKey: ['staff-tasks-report', month, departmentId],
    queryFn: () => getStaffTaskMonthlyReport({ month, departmentId }),
    refetchOnMount: 'always',
  });
  const rows = report.data?.items ?? [];
  const summary = report.isError ? undefined : report.data?.summary;

  const excel = useMutation({
    mutationFn: (params: StaffTaskMonthlyReportParams) => exportStaffTaskMonthlyReport(params),
    onSuccess: () => toast.success('Xuất file Excel thành công'),
    onError: (e) => showErrorToast(e, 'Không thể xuất file Excel'),
  });

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <MonthStepper value={month} onChange={(next) => isReportMonth(next) && setMonth(next)} className="min-w-56" />
        <div className="ml-auto flex flex-none items-center gap-2">
          {canFilter && <FilterDrawer groups={groups} value={filters} onChange={setFilters} />}
          <Button
            variant="outline"
            icon={<FileSpreadsheet size={18} />}
            iconOnly="mobile"
            loading={excel.isPending}
            disabled={report.isLoading || report.isError || rows.length === 0}
            onClick={() => excel.mutate({ month, departmentId })}
          >
            Xuất Excel
          </Button>
        </div>
      </div>

      {summary && (
        <>
          <StatGrid
            items={[
              { label: 'Tổng việc', value: summary.totalCount, icon: ClipboardList },
              { label: 'Đã hoàn thành', value: summary.completedCount, icon: CircleCheck },
              { label: 'Chưa hoàn thành', value: summary.incompleteCount, icon: Hourglass },
              { label: 'Quá hạn', value: summary.overdueCount, icon: AlertTriangle },
            ]}
          />
          <ReportRates summary={summary} />
        </>
      )}

      <TabState
        loading={report.isLoading}
        error={report.isError}
        onRetry={() => report.refetch()}
        empty={rows.length === 0}
        emptyText={
          departmentId
            ? 'Phòng ban đã chọn không có công việc nào đến hạn trong tháng này.'
            : 'Không có công việc nào đến hạn trong tháng này.'
        }
      >
        <ReportList rows={rows} />
        {report.data && (
          <p className="text-xs tabular-nums text-slate-500">Số liệu tính lúc {formatGeneratedAt(report.data.generatedAt)}.</p>
        )}
      </TabState>
    </div>
  );
}
