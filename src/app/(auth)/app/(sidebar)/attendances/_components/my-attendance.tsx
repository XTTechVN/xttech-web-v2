'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, keepPreviousData } from '@tanstack/react-query';
import { AlertCircle, Briefcase, Calendar, Clock, LogIn, LogOut, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteAttendance, getAttendances } from '@/actions';
import { AutoTimekeepingModal } from '@/components';
import { RoutePlaybackModal } from '@/components/map-modal';
import { StatGrid, TabState } from '@/components-remake';
import { useCan, useMyTodayAttendance } from '@/hooks';
import type { Attendance } from '@/types';
import { currentMonth, isUnexcusedLateOrEarly, showErrorToast } from '@/utils';
import queryClient from '@/utils/query';
import AddAdjustmentDrawer from '../adjustments/_components/list/add-drawer';
import { DeleteAttendanceModal } from './list/delete-modal';
import { AttendanceDrawer } from './list/detail-drawer';
import { personName } from './list/format';
import { AttendanceList } from './list/list';
import { periodRange } from './list/period-bar';
import type { HeaderRender, PageAction } from './attendance-view';
import { MonthNav } from './month-nav';
import { OvertimeDrawer } from './overtime-drawer';

// Thẻ tổng hợp của một tháng; mỗi ca trong ngày chỉ tính một lần (cùng quy tắc với báo cáo)
function monthStats(items: Attendance[]) {
  let workingDays = 0;
  let leave = 0;
  let absent = 0;
  let late = 0;
  const counted = new Set<string>();
  for (const a of items) {
    const key = a.workShiftId != null ? `${a.workDate}:${a.workShiftId}` : null;
    if (a.workValue && !(key && counted.has(key))) {
      workingDays += a.workValue;
      if (key) counted.add(key);
    }
    if (a.status === 'leave') leave++;
    if (a.status === 'absent') absent++;
    if (isUnexcusedLateOrEarly(a)) late++;
  }
  return [
    { label: 'Ngày công', value: Math.round(workingDays * 100) / 100, icon: Calendar },
    { label: 'Nghỉ phép', value: leave, icon: Briefcase },
    { label: 'Vắng mặt', value: absent, icon: UserX },
    { label: 'Muộn / về sớm', value: late, icon: AlertCircle },
  ];
}

// Tab "Của tôi": chấm công của chính mình theo tháng (mặc định tháng này), thẻ tổng hợp tháng, chấm công và đăng ký tăng ca
export function MyAttendance({ header }: { header: HeaderRender }) {
  const { can, me } = useCan();
  const myId = me?.user.id;
  const [month, setMonth] = useState(currentMonth);
  const range = useMemo(() => periodRange({ mode: 'month', month, from: '', to: '' }), [month]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Attendance | null>(null);
  const [complaint, setComplaint] = useState<Attendance | null>(null);
  const [route, setRoute] = useState<Attendance | null>(null);
  const [timekeeping, setTimekeeping] = useState(false);
  const [overtime, setOvertime] = useState(false);
  // Chỉ hiện 'Check-out' khi có phiên chấm công đang mở hợp lệ của hôm nay
  const { isWorkingShift: isCheckOut } = useMyTodayAttendance();

  // Một tháng tối đa vài chục bản ghi: tải cả tháng một lần, dùng chung cho thẻ và danh sách
  const list = useQuery({
    queryKey: ['attendances', 'mine', myId, range.from],
    queryFn: () => getAttendances({ userId: myId, startDate: range.from, endDate: range.to, limit: 200 }),
    enabled: !!myId,
    placeholderData: keepPreviousData,
  });
  const rows = useMemo(() => list.data?.items ?? [], [list.data]);
  const stats = useMemo(() => monthStats(rows), [rows]);
  const selected = rows.find((r) => r.id === selectedId) ?? null;

  const { mutate: remove, isPending } = useMutation({
    mutationFn: (id: number) => deleteAttendance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendances'] });
      toast.success('Đã xóa chấm công thành công');
      setDeleting(null);
    },
    onError: (e) => showErrorToast(e, 'Có lỗi xảy ra khi xóa bản ghi chấm công'),
  });

  const primary: PageAction | undefined = can(isCheckOut ? 'attendance:checkout' : 'attendance:checkin')
    ? {
        key: 'timekeeping',
        label: isCheckOut ? 'Check-out' : 'Check-in',
        icon: isCheckOut ? <LogOut size={18} /> : <LogIn size={18} />,
        onClick: () => setTimekeeping(true),
      }
    : undefined;
  const secondary: PageAction[] = can('attendance_request:create')
    ? [{ key: 'overtime', label: 'Đăng ký tăng ca', icon: <Clock size={18} />, onClick: () => setOvertime(true) }]
    : [];

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      {header({ primary, secondary })}

      <StatGrid items={stats} />

      <MonthNav value={month} onChange={setMonth} />

      <TabState
        loading={list.isLoading}
        error={list.isError}
        onRetry={() => list.refetch()}
        empty={rows.length === 0}
        emptyText={`Bạn chưa có bản ghi chấm công nào trong tháng ${Number(month.slice(5))}/${month.slice(0, 4)}.`}
      >
        <AttendanceList rows={rows} showUser={false} onOpen={(a) => setSelectedId(a.id)} />
      </TabState>

      <AttendanceDrawer
        attendance={selected}
        showUser={false}
        onClose={() => setSelectedId(null)}
        onDelete={setDeleting}
        onComplain={setComplaint}
        onRoute={setRoute}
      />
      <DeleteAttendanceModal
        attendance={deleting}
        isPending={isPending}
        onClose={() => setDeleting(null)}
        onConfirm={(id) => remove(id, { onSuccess: () => setSelectedId((cur) => (cur === id ? null : cur)) })}
      />
      <AddAdjustmentDrawer open={!!complaint} data={complaint} onClose={() => setComplaint(null)} />
      <OvertimeDrawer open={overtime} onClose={() => setOvertime(false)} onSuccess={() => queryClient.invalidateQueries({ queryKey: ['adjustment-requests'] })} />
      <AutoTimekeepingModal
        open={timekeeping}
        onClose={() => setTimekeeping(false)}
        onSuccess={() => ['attendances', 'attendances-stats', 'my-today-attendance'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }))}
        hasCheckedIn={isCheckOut}
      />
      {route && (
        <RoutePlaybackModal
          isOpen
          onClose={() => setRoute(null)}
          userId={route.userId}
          userName={personName(route)}
          attendanceId={route.id}
          initialDate={route.workDate}
        />
      )}
    </div>
  );
}
