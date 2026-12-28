'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteHoliday, getHolidays } from '@/actions';
import { Button, ConfirmDelete, DataTable, IconAction, TabState, type Column } from '@/components-remake';
import { useCan } from '@/hooks';
import type { Holiday } from '@/types';
import { showErrorToast } from '@/utils';
import { localDay } from '@/utils/month';
import queryClient from '@/utils/query';
import { HolidayFormDrawer } from './form-drawer';
import { dayCount, fmtRange, scopeText } from './format';

const COLUMNS: Column<Holiday>[] = [
  { key: 'name', header: 'Tên ngày lễ', render: (h) => <span className="font-medium text-slate-900">{h.name}</span> },
  { key: 'range', header: 'Thời gian', className: 'tabular-nums', render: fmtRange },
  { key: 'days', header: 'Số ngày', className: 'tabular-nums', render: dayCount },
  { key: 'scope', header: 'Áp dụng', render: scopeText },
];

const HolidayCard = (h: Holiday) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-start justify-between gap-2">
      <span className="min-w-0 text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{h.name}</span>
      <span className="flex-none text-xs tabular-nums text-slate-500">{dayCount(h)} ngày</span>
    </div>
    <span className="text-sm tabular-nums text-slate-600">{fmtRange(h)}</span>
    <span className="text-xs text-slate-500 [overflow-wrap:anywhere]">{scopeText(h)}</span>
  </div>
);

export default function HolidayTable() {
  const { can } = useCan();
  const [year, setYear] = useState(() => Number(localDay().slice(0, 4)));
  // undefined = đóng, null = thêm mới
  const [editing, setEditing] = useState<Holiday | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Holiday | null>(null);

  const list = useQuery({ queryKey: ['holidays', year], queryFn: () => getHolidays(year) });
  const rows = list.data ?? [];

  const { mutate: remove, isPending } = useMutation({
    mutationFn: (id: number) => deleteHoliday(id),
    onSuccess: () => {
      ['holidays', 'department-roster', 'department-roster-month'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
      toast.success('Đã xóa ngày nghỉ lễ');
      setDeleting(null);
      setEditing(undefined);
    },
    onError: (e) => showErrorToast(e, 'Không xóa được ngày nghỉ lễ'),
  });

  const addButton = can('work_shift:create') && (
    <Button icon={<Plus size={18} />} iconOnly="mobile" onClick={() => setEditing(null)}>
      Thêm ngày nghỉ lễ
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <IconAction label="Năm trước" onClick={() => setYear((y) => y - 1)}>
            <ChevronLeft size={18} />
          </IconAction>
          <span className="min-w-20 text-center text-sm font-medium tabular-nums text-slate-900" aria-live="polite">
            Năm {year}
          </span>
          <IconAction label="Năm sau" onClick={() => setYear((y) => y + 1)}>
            <ChevronRight size={18} />
          </IconAction>
        </div>
        {addButton}
      </div>

      <TabState
        loading={list.isLoading}
        error={list.isError}
        onRetry={() => list.refetch()}
        empty={rows.length === 0}
        emptyText={`Chưa có ngày nghỉ lễ nào trong năm ${year}.`}
      >
        <DataTable
          caption={`Ngày nghỉ lễ năm ${year}`}
          rows={rows}
          rowKey={(h) => h.id}
          columns={COLUMNS}
          card={HolidayCard}
          onOpen={can('work_shift:update') ? setEditing : undefined}
        />
      </TabState>

      <HolidayFormDrawer
        isOpen={editing !== undefined}
        holiday={editing ?? null}
        onDelete={can('work_shift:delete') ? setDeleting : undefined}
        onClose={() => setEditing(undefined)}
      />
      <ConfirmDelete
        isOpen={!!deleting}
        title="Xóa ngày nghỉ lễ"
        pending={isPending}
        warning={
          deleting && deleting.startDate < localDay()
            ? 'Ngày đã qua: các dòng vắng mặt đã xóa trước đó không tự tạo lại.'
            : 'Các ngày này sẽ được tính là ngày làm việc bình thường.'
        }
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting.id)}
      >
        Xóa{' '}
        <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{deleting && `${deleting.name} (${fmtRange(deleting)})`}</strong>?
      </ConfirmDelete>
    </div>
  );
}
