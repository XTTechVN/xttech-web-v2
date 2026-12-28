'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createHoliday, updateHoliday } from '@/actions';
import { Input } from '@/components';
import { Chip, DateTimeField } from '@/components-remake';
import { useCan, useDepartmentOptions } from '@/hooks';
import type { Holiday, HolidayPayload } from '@/types';
import { showErrorToast } from '@/utils';
import { localDay } from '@/utils/month';
import queryClient from '@/utils/query';
import { dayCount } from './format';

export const HOLIDAY_FORM_ID = 'holiday-form';
const MAX_DAYS = 31;

interface Props {
  initial: Holiday | null;
  onDone: () => void;
  onPendingChange: (pending: boolean) => void;
}

type Errors = Partial<Record<'name' | 'startDate' | 'endDate' | 'departments', string>>;

const validate = ({ name, startDate, endDate, appliesToAll, departmentIds }: HolidayPayload): Errors => {
  const errors: Errors = {};
  if (!name) errors.name = 'Nhập tên ngày lễ';
  if (!startDate) errors.startDate = 'Chọn ngày bắt đầu';
  if (!endDate) errors.endDate = 'Chọn ngày kết thúc';
  else if (startDate && endDate < startDate) errors.endDate = 'Ngày kết thúc phải từ ngày bắt đầu trở đi';
  else if (startDate && dayCount({ startDate, endDate }) > MAX_DAYS) errors.endDate = `Tối đa ${MAX_DAYS} ngày`;
  if (!appliesToAll && departmentIds.length === 0) errors.departments = 'Chọn ít nhất một phòng ban';
  return errors;
};

// Form thêm / sửa ngày nghỉ lễ: chỉ phần thân, drawer cha lo khung và nút Lưu
export function HolidayForm({ initial, onDone, onPendingChange }: Props) {
  const { can } = useCan();
  const departments = useDepartmentOptions(can('department:read'));
  const [name, setName] = useState(initial?.name ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [appliesToAll, setAppliesToAll] = useState(initial?.appliesToAll ?? true);
  const [selected, setSelected] = useState<number[]>(() => initial?.departments.map((d) => d.id) ?? []);
  // Chỉ báo lỗi sau lần bấm Lưu đầu tiên; sửa đúng ô nào thì lỗi ô đó tự hết
  const [submitted, setSubmitted] = useState(false);
  const payload: HolidayPayload = { name: name.trim(), startDate, endDate, appliesToAll, departmentIds: appliesToAll ? [] : selected };
  const invalid = validate(payload);
  const errors: Errors = submitted ? invalid : {};

  const { mutate, isPending } = useMutation({
    mutationFn: (data: HolidayPayload) => (initial ? updateHoliday(initial.id, data) : createHoliday(data)),
    onSuccess: () => {
      // Khai bù ngày đã qua có thể xóa dòng vắng, nên bảng công và lịch làm việc cũng phải tải lại
      ['holidays', 'attendances', 'department-roster', 'department-roster-month'].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
      toast.success(initial ? 'Đã cập nhật ngày nghỉ lễ' : 'Đã thêm ngày nghỉ lễ');
      onDone();
    },
    onError: (e) => showErrorToast(e, 'Không lưu được ngày nghỉ lễ'),
  });

  useEffect(() => {
    onPendingChange(isPending);
  }, [isPending, onPendingChange]);

  const changeStart = (value: string) => {
    setStartDate(value);
    if (value && (!endDate || endDate < value)) setEndDate(value);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(invalid).length === 0) mutate(payload);
  };

  const toggle = (id: number) => setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <form id={HOLIDAY_FORM_ID} onSubmit={submit} className="flex flex-col gap-4">
      <Input
        label="Tên ngày lễ *"
        placeholder="Ví dụ: Tết Dương lịch"
        fullWidth
        maxLength={150}
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
      />
      <div className="grid grid-cols-2 gap-3">
        <DateTimeField label="Từ ngày *" value={startDate} onChange={changeStart} error={errors.startDate} />
        <DateTimeField label="Đến ngày *" value={endDate} min={startDate || undefined} onChange={setEndDate} error={errors.endDate} />
      </div>
      {startDate && startDate < localDay() && (
        <p className="rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Ngày đã qua: dòng vắng mặt do hệ thống tự ghi sẽ bị xóa. Dòng đã có khiếu nại và tháng đã chốt công được giữ nguyên.
        </p>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-slate-700">Áp dụng cho</legend>
        <div className="flex flex-wrap gap-2">
          <Chip selected={appliesToAll} onClick={() => setAppliesToAll(true)}>
            Tất cả phòng ban
          </Chip>
          <Chip selected={!appliesToAll} onClick={() => setAppliesToAll(false)}>
            Chọn phòng ban
          </Chip>
        </div>
        {!appliesToAll && (
          <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {departments.map((d) => (
              <Chip key={d.id} selected={selected.includes(d.id)} onClick={() => toggle(d.id)}>
                {d.name}
              </Chip>
            ))}
            {departments.length === 0 && <p className="text-sm text-slate-500">Chưa có phòng ban để chọn.</p>}
          </div>
        )}
        {errors.departments && (
          <p role="alert" className="text-xs text-red-600">
            {errors.departments}
          </p>
        )}
      </fieldset>
    </form>
  );
}
