'use client';

import { useQuery } from '@tanstack/react-query';
import { getAttendances } from '@/actions';
import { Drawer, DrawerBody, DrawerHeader, DrawerSection, InfoRow, TabState, Tag } from '@/components-remake';
import { getAttendanceStatusLabel, type AttendanceReportItem } from '@/types';
import { earlyText, excusedSummary, lateText } from '@/utils';
import { fmtDate, hhmm, statusTone } from '../list/format';
import { POLICY, reportName, workDaysText } from './format';

interface Props {
  row: AttendanceReportItem | null;
  from: string;
  to: string;
  onClose: () => void;
}

const countText = (days: number, minutes: number) => (days > 0 ? `${days} ngày${minutes ? ` · ${minutes} phút` : ''}` : '–');

// Xem nhanh công của một nhân sự trong kỳ: tổng hợp + từng ngày chấm công
export function ReportDetailDrawer({ row, from, to, onClose }: Props) {
  const days = useQuery({
    queryKey: ['attendances', 'report-detail', row?.userId, from, to],
    queryFn: () => getAttendances({ userId: row!.userId, startDate: from, endDate: to, limit: 200 }),
    enabled: !!row,
  });
  const items = days.data?.items ?? [];
  const name = row ? reportName(row) : '';

  return (
    <Drawer isOpen={!!row} onClose={onClose} label={`Công của ${name}`}>
      {row && (
        <>
          <DrawerHeader compact title={name} onClose={onClose} />
          <DrawerBody>
            <div className="pt-4">
              <DrawerSection title={`Kỳ ${fmtDate(from)} – ${fmtDate(to)}`}>
                <dl className="flex flex-col gap-2">
                  <InfoRow label="Phòng ban">{row.departmentName || 'Chưa gán'}</InfoRow>
                  <InfoRow label="Chính sách">{POLICY[row.attendancePolicy ?? 'administrative']?.label ?? row.attendancePolicy}</InfoRow>
                  <InfoRow label="Ngày công">{workDaysText(row)}</InfoRow>
                  <InfoRow label="Tổng giờ">
                    <span className="tabular-nums">{row.totalHours} giờ</span>
                  </InfoRow>
                  <InfoRow label="Đi muộn">
                    {countText(row.lateDays, row.lateMinutes)}
                    {row.excusedLateDays > 0 && <span className="block text-xs text-slate-500">Có phép: {excusedSummary(row.excusedLateDays, row.excusedLateMinutes)}</span>}
                  </InfoRow>
                  <InfoRow label="Về sớm">
                    {countText(row.earlyLeaveDays, row.earlyLeaveMinutes)}
                    {row.excusedEarlyLeaveDays > 0 && (
                      <span className="block text-xs text-slate-500">Có phép: {excusedSummary(row.excusedEarlyLeaveDays, row.excusedEarlyLeaveMinutes)}</span>
                    )}
                  </InfoRow>
                  <InfoRow label="Tăng ca">{row.overtimeDays > 0 ? `${row.overtimeDays} buổi · ${row.overtimeHours} giờ` : '–'}</InfoRow>
                </dl>
              </DrawerSection>

              <DrawerSection title="Ngày chấm công" hint={days.data ? String(items.length) : undefined}>
                <TabState
                  loading={days.isLoading}
                  error={days.isError}
                  onRetry={() => days.refetch()}
                  empty={items.length === 0}
                  emptyText="Không có bản ghi chấm công nào trong kỳ."
                >
                  <ul className="-mx-4 divide-y divide-slate-100">
                    {items.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-sm tabular-nums text-slate-900">{fmtDate(a.workDate)}</p>
                          <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                            {hhmm(a.checkIn)} – {hhmm(a.checkOut)} · {a.totalHours ?? 0} giờ
                          </p>
                        </div>
                        <Tag tone={statusTone(a.status)}>
                          {[lateText(a), earlyText(a)].filter(Boolean).join(' · ') || getAttendanceStatusLabel(a.status)}
                        </Tag>
                      </li>
                    ))}
                  </ul>
                </TabState>
              </DrawerSection>
            </div>
          </DrawerBody>
        </>
      )}
    </Drawer>
  );
}
