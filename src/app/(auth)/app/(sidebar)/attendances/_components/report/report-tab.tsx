'use client';

import { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, Calendar, Clock, FileSpreadsheet, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { exportAttendanceReport, getAttendanceReport, getDepartments } from '@/actions';
import { Avatar } from '@/components';
import { FilterDrawer, SearchField, StatGrid, TabState, Tag, type FilterGroup } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { useCan, useDebounce } from '@/hooks';
import type { AttendanceReportItem, Department } from '@/types';
import { currentMonth, getFileUrl, showErrorToast } from '@/utils';
import type { HeaderRender, PageAction } from '../attendance-view';
import { periodRange } from '../list/period-bar';
import { MonthNav } from '../month-nav';
import { ReportDetailDrawer } from './detail-drawer';
import { usePeriodLock } from './period-lock';
import { policyOf, reportName, workDaysText } from './format';

const POLICY_GROUP: FilterGroup = {
  key: 'policy',
  label: 'Chính sách',
  side: false,
  options: [
    { value: 'administrative', label: 'Hành chính' },
    { value: 'seasonal', label: 'Thời vụ' },
    { value: 'part_time', label: 'Part-time' },
  ],
};

/** "2 ngày" + dòng phụ số phút; không có thì gạch */
function Count({ days, minutes, tone }: { days: number; minutes?: number; tone: string }) {
  if (!days) return <span className="text-slate-400">–</span>;
  return (
    <div className="tabular-nums">
      <span className={tone}>{days} ngày</span>
      {!!minutes && <span className="block text-xs text-slate-500">{minutes} phút</span>}
    </div>
  );
}

function Person({ row }: { row: AttendanceReportItem }) {
  const name = reportName(row);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar src={getFileUrl(row.avatar) || undefined} name={name} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900" title={name}>
          {name}
        </p>
        <p className="truncate text-xs text-slate-500 xl:hidden">{row.departmentName || 'Chưa gán phòng ban'}</p>
      </div>
    </div>
  );
}

const COLUMNS: Column<AttendanceReportItem>[] = [
  { key: 'user', header: 'Nhân sự', render: (r) => <Person row={r} /> },
  { key: 'department', header: 'Phòng ban', wide: true, render: (r) => r.departmentName || <span className="text-slate-400">Chưa gán</span> },
  { key: 'policy', header: 'Chính sách', className: 'w-32', render: (r) => <Tag tone={policyOf(r).tone}>{policyOf(r).label}</Tag> },
  { key: 'workDays', header: 'Ngày công', className: 'w-28 tabular-nums', render: (r) => <span className="text-slate-900">{workDaysText(r)}</span> },
  { key: 'hours', header: 'Tổng giờ', className: 'w-24 tabular-nums', render: (r) => <span className="text-slate-900">{r.totalHours} giờ</span> },
  { key: 'late', header: 'Đi muộn', className: 'w-24', render: (r) => <Count days={r.lateDays} minutes={r.lateMinutes} tone="text-amber-700" /> },
  { key: 'early', header: 'Về sớm', className: 'w-24', render: (r) => <Count days={r.earlyLeaveDays} minutes={r.earlyLeaveMinutes} tone="text-orange-700" /> },
  {
    key: 'overtime',
    header: 'Tăng ca',
    className: 'w-24 tabular-nums',
    wide: true,
    render: (r) => (r.overtimeDays > 0 ? `${r.overtimeDays} buổi` : <span className="text-slate-400">–</span>),
  },
];

/** Thẻ dưới 1024px: tên + chính sách; dòng dưới là các con số chính */
function ReportCard({ row }: { row: AttendanceReportItem }) {
  const policy = policyOf(row);
  const extras = [row.lateDays > 0 && `Muộn ${row.lateDays}`, row.earlyLeaveDays > 0 && `Sớm ${row.earlyLeaveDays}`, row.overtimeDays > 0 && `Tăng ca ${row.overtimeDays}`].filter(Boolean);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <Person row={row} />
        <Tag tone={policy.tone}>{policy.label}</Tag>
      </div>
      <p className="mt-1 text-sm tabular-nums text-slate-600">
        {workDaysText(row)} · {row.totalHours} giờ
        {extras.length > 0 && <span className="text-amber-700"> · {extras.join(' · ')}</span>}
      </p>
    </div>
  );
}

// Tab "Thống kê": bảng công từng nhân sự theo tháng, chốt công và xuất Excel
export function ReportTab({ header }: { header: HeaderRender }) {
  const { can } = useCan();
  const [month, setMonth] = useState(currentMonth);
  const range = useMemo(() => periodRange({ mode: 'month', month, from: '', to: '' }), [month]);
  const [search, setSearch] = useState('');
  const keyword = useDebounce(search.trim(), 300);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  const params = {
    fromDate: range.from,
    toDate: range.to,
    departmentId: filters.department ? Number(filters.department) : undefined,
    attendancePolicy: filters.policy || undefined,
    search: keyword || undefined,
  };
  const report = useQuery({
    queryKey: ['attendance-report', params],
    queryFn: () => getAttendanceReport(params),
    placeholderData: keepPreviousData,
  });
  const departments = useQuery({
    queryKey: ['departments', 'report-filter'],
    queryFn: () => getDepartments({ limit: 100 }),
    enabled: can('department:read'),
  });

  const rows = report.data?.items ?? [];
  const s = report.data?.summary;
  const stats = [
    { label: 'Nhân sự có công', value: s?.totalEmployees ?? 0, icon: Users },
    { label: 'Tổng ngày công', value: s?.totalWorkDays ?? 0, icon: Calendar },
    {
      label: 'Tổng giờ làm',
      value: s?.totalHours ?? 0,
      icon: Clock,
      hint: s?.totalOvertimeDays ? `Tăng ca ${s.totalOvertimeDays} lượt` : undefined,
    },
    {
      label: 'Muộn / về sớm',
      value: (s?.totalLateDays ?? 0) + (s?.totalEarlyLeaveDays ?? 0),
      icon: AlertCircle,
      hint: `Có phép: ${(s?.totalExcusedLateDays ?? 0) + (s?.totalExcusedEarlyLeaveDays ?? 0)}`,
    },
  ];

  const groups: FilterGroup[] = [
    ...(can('department:read')
      ? [{ key: 'department', label: 'Phòng ban', options: (departments.data?.items ?? []).map((d: Department) => ({ value: String(d.id), label: d.name })) }]
      : []),
    POLICY_GROUP,
  ];

  const exporting = useMutation({
    mutationFn: () => exportAttendanceReport(params),
    onSuccess: () => toast.success('Đã xuất file Excel'),
    onError: (e) => showErrorToast(e, 'Không xuất được file Excel'),
  });
  const primary: PageAction | undefined = can('attendance_report:export')
    ? {
        key: 'export',
        label: exporting.isPending ? 'Đang xuất…' : 'Xuất Excel',
        icon: <FileSpreadsheet size={18} />,
        onClick: () => !exporting.isPending && exporting.mutate(),
      }
    : undefined;

  const lock = usePeriodLock(month);
  const monthLabel = `${Number(month.slice(5))}/${month.slice(0, 4)}`;

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      {header({ primary, secondary: [] })}

      {!report.isError && <StatGrid items={stats} />}

      <MonthNav value={month} onChange={setMonth} status={lock.status} />

      <div className="flex items-center gap-2">
        <SearchField className="md:max-w-none" value={search} onChange={setSearch} label="Tìm nhân sự" placeholder="Tìm theo tên, email..." />
        <FilterDrawer groups={groups} value={filters} onChange={setFilters} />
        {lock.action}
      </div>

      <TabState
        loading={report.isLoading}
        error={report.isError}
        onRetry={() => report.refetch()}
        empty={rows.length === 0}
        emptyText={keyword || Object.values(filters).some(Boolean) ? 'Không có nhân sự nào khớp bộ lọc.' : `Chưa có dữ liệu chấm công tháng ${monthLabel}.`}
      >
        <DataTable
          caption={`Bảng công tháng ${monthLabel}. Bấm vào một dòng để xem chi tiết.`}
          rows={rows}
          rowKey={(r) => r.userId}
          columns={COLUMNS}
          onOpen={(r) => setOpenId(r.userId)}
          card={(r) => <ReportCard row={r} />}
        />
      </TabState>

      {lock.dialog}
      <ReportDetailDrawer row={rows.find((r) => r.userId === openId) ?? null} from={range.from} to={range.to} onClose={() => setOpenId(null)} />
    </div>
  );
}
