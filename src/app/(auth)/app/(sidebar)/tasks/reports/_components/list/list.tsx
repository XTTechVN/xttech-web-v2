'use client';

import { DataTable, Tag, type Column } from '@/components-remake';
import type { StaffTaskEmployeeReportRow } from '@/types';
import { cn } from '@/utils';
import { formatRate } from './format';

// Chia bề ngang theo tỷ lệ để bảng cân đối ở mọi cỡ màn hình; canh trên để số ở các cột thẳng một hàng
const NUM = 'w-[10%] px-2 text-center align-top tabular-nums';

const nameOf = (r: StaffTaskEmployeeReportRow) => r.assigneeName || r.assigneeEmail || '—';

/** Số 0 làm mờ để mắt dừng ở chỗ có việc */
function Count({ value, tone = 'text-slate-900' }: { value: number; tone?: string }) {
  return <span className={cn('block font-medium tabular-nums', value > 0 ? tone : 'text-slate-400')}>{value}</span>;
}

function CountRate({ value, rate, tone }: { value: number; rate: number | null; tone?: string }) {
  return (
    <>
      <Count value={value} tone={tone} />
      <span className="block text-xs tabular-nums text-slate-500">{formatRate(rate)}</span>
    </>
  );
}

function Employee({ row }: { row: StaffTaskEmployeeReportRow }) {
  return (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 truncate text-sm font-semibold text-slate-900" title={nameOf(row)}>
          {nameOf(row)}
        </span>
        {row.isFormerEmployee && <Tag className="flex-none">Đã nghỉ</Tag>}
      </span>
      <span className="block truncate text-xs text-slate-500" title={row.departmentName ?? undefined}>
        {row.departmentName || '—'}
      </span>
    </>
  );
}

const COLUMNS: Column<StaffTaskEmployeeReportRow>[] = [
  { key: 'employee', header: 'Nhân viên', className: 'w-[22%] max-w-0', render: (r) => <Employee row={r} /> },
  { key: 'total', header: 'Được giao', className: NUM, render: (r) => <Count value={r.totalCount} /> },
  { key: 'completed', header: 'Đã xong', className: NUM, render: (r) => <Count value={r.completedCount} /> },
  {
    key: 'onTime',
    header: 'Đúng hạn',
    className: NUM,
    render: (r) => <CountRate value={r.completedOnTimeCount} rate={r.onTimeRate} tone="text-green-700" />,
  },
  {
    key: 'late',
    header: 'Trễ hạn',
    className: NUM,
    render: (r) => <CountRate value={r.completedLateCount} rate={r.lateRate} tone="text-amber-700" />,
  },
  { key: 'incomplete', header: 'Chưa xong', className: NUM, render: (r) => <CountRate value={r.incompleteCount} rate={r.incompleteRate} /> },
  { key: 'overdue', header: 'Quá hạn', className: NUM, render: (r) => <Count value={r.overdueCount} tone="text-red-600" /> },
  { key: 'cancelled', header: 'Đã hủy', className: NUM, wide: true, render: (r) => <Count value={r.cancelledCount} tone="text-slate-600" /> },
  { key: 'selfReport', header: 'Tự báo cáo', className: NUM, render: (r) => <Count value={r.selfReportCount} /> },
];

function Metric({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-xs text-slate-500">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function Card({ row }: { row: StaffTaskEmployeeReportRow }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Employee row={row} />
        </div>
        <p className="flex-none text-right text-xs text-slate-500">
          Được giao <span className="text-sm font-semibold tabular-nums text-slate-900">{row.totalCount}</span>
          <span className="block">
            Đã xong <span className="text-sm font-semibold tabular-nums text-slate-900">{row.completedCount}</span>
          </span>
        </p>
      </div>
      <dl className="grid grid-cols-[repeat(4,minmax(0,1fr))] gap-2">
        <Metric label="Đúng hạn">
          <CountRate value={row.completedOnTimeCount} rate={row.onTimeRate} tone="text-green-700" />
        </Metric>
        <Metric label="Trễ hạn">
          <CountRate value={row.completedLateCount} rate={row.lateRate} tone="text-amber-700" />
        </Metric>
        <Metric label="Chưa xong">
          <CountRate value={row.incompleteCount} rate={row.incompleteRate} />
        </Metric>
        <Metric label="Quá hạn">
          <Count value={row.overdueCount} tone="text-red-600" />
        </Metric>
      </dl>
      {row.cancelledCount > 0 && <p className="text-xs tabular-nums text-slate-500">Đã hủy: {row.cancelledCount}</p>}
      {row.selfReportCount > 0 && <p className="text-xs tabular-nums text-slate-500">Tự báo cáo: {row.selfReportCount}</p>}
    </div>
  );
}

// Thứ tự dòng do backend quyết định (trùng với file Excel), không sắp lại ở đây
export function ReportList({ rows }: { rows: StaffTaskEmployeeReportRow[] }) {
  return (
    <DataTable
      caption="Thống kê công việc trong tháng theo từng nhân viên"
      rows={rows}
      rowKey={(r) => r.assigneeId}
      columns={COLUMNS}
      card={(r) => <Card row={r} />}
    />
  );
}
