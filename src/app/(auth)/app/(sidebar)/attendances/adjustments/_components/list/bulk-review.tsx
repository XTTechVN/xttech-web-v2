'use client';

import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { bulkReviewAdjustmentRequests } from '@/actions';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, type RowSelection } from '@/components-remake';
import type { AttendanceAdjustmentRequest, BulkReviewPayload } from '@/types';
import { showErrorToast } from '@/utils';
import { fmtDate, invalidateAdjustmentData, personName } from './format';

type Row = AttendanceAdjustmentRequest;
type Status = BulkReviewPayload['status'];

/** Máy chủ nhận tối đa chừng này đơn mỗi lần */
const MAX = 50;

const isSelectable = (r: Row) => !!r._can?.review && r.status === 'pending';

export function useReviewSelection(rows: Row[]) {
  const [picked, setPicked] = useState<number[]>([]);
  const selectable = useMemo(() => rows.filter(isSelectable).slice(0, MAX), [rows]);
  // Chỉ tính đơn còn đang hiện: đổi bộ lọc hoặc đơn đã được người khác duyệt thì tự bỏ chọn
  const selected = useMemo(() => rows.filter((r) => isSelectable(r) && picked.includes(r.id)), [rows, picked]);
  const ids = selected.map((r) => r.id);
  const allSelected = selectable.length > 0 && selectable.every((r) => ids.includes(r.id));

  const selection: RowSelection<Row> = {
    isSelected: (r) => ids.includes(r.id),
    isSelectable: (r) => isSelectable(r) && (ids.includes(r.id) || ids.length < MAX),
    onToggle: (r) => setPicked(ids.includes(r.id) ? ids.filter((id) => id !== r.id) : [...ids, r.id]),
    allSelected,
    partial: ids.length > 0 && !allSelected,
    onToggleAll: () => setPicked(allSelected ? [] : selectable.map((r) => r.id)),
  };
  return { selection, selected, clear: () => setPicked([]) };
}

export function BulkReviewBar({ selected, onClear }: { selected: Row[]; onClear: () => void }) {
  const count = selected.length;
  const [status, setStatus] = useState<Status | null>(null);
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState<string[]>([]);

  const close = () => {
    setStatus(null);
    setNote('');
    setFailed([]);
  };

  const review = useMutation({
    mutationFn: (v: { status: Status; requests: Row[] }) =>
      bulkReviewAdjustmentRequests({ ids: v.requests.map((r) => r.id), status: v.status, reviewNote: note.trim() || null }),
    onSuccess: (results, { status: value, requests }) => {
      const errors = results.filter((r) => !r.ok);
      const done = results.length - errors.length;
      invalidateAdjustmentData();
      if (done > 0) toast.success(`${value === 'approved' ? 'Đã duyệt' : 'Đã từ chối'} ${done} đơn`);
      onClear();
      if (errors.length === 0) return close();
      // Đơn lỗi không chặn đơn khác: giữ hộp thoại để đọc lý do từng đơn
      setFailed(
        errors.map((e) => {
          const request = requests.find((r) => r.id === e.id);
          return `${personName(request?.user)}, ${fmtDate(request?.workDate)}: ${e.message ?? 'Không xử lý được'}`;
        }),
      );
    },
    onError: (e) => showErrorToast(e, 'Không thể xử lý các đơn đã chọn'),
  });

  const send = () => {
    if (status === 'rejected' && !note.trim()) return void toast.error('Vui lòng nhập lý do từ chối');
    if (status) review.mutate({ status, requests: selected });
  };

  const title = failed.length > 0 ? 'Đơn chưa xử lý được' : status === 'rejected' ? `Từ chối ${count} đơn` : `Duyệt ${count} đơn`;

  return (
    <>
      {count > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-block border border-primary/30 bg-primary/5 px-3 py-2">
          <p className="mr-auto text-sm font-medium tabular-nums text-slate-900">Đã chọn {count} đơn</p>
          <Button variant="outline" onClick={onClear}>
            Bỏ chọn
          </Button>
          <Button variant="outline" onClick={() => setStatus('rejected')}>
            Từ chối
          </Button>
          <Button onClick={() => setStatus('approved')}>Duyệt</Button>
        </div>
      )}
      <Drawer isOpen={!!status} onClose={() => !review.isPending && close()} label="Duyệt nhiều khiếu nại">
        <DrawerHeader compact title={title} onClose={() => !review.isPending && close()} />
        <DrawerBody>
          <div className="pt-4">
            {failed.length > 0 ? (
              <>
                <p className="mb-2 text-sm text-slate-600">{`${failed.length} đơn chưa xử lý được, các đơn còn lại đã xong:`}</p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-900">
                  {failed.map((message, i) => (
                    <li key={i}>{message}</li>
                  ))}
                </ul>
              </>
            ) : (
              <Textarea
                label={status === 'rejected' ? 'Lý do từ chối *' : 'Ghi chú duyệt (không bắt buộc)'}
                rows={4}
                fullWidth
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            )}
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="flex-1 md:flex-none" disabled={review.isPending} onClick={close}>
              {failed.length > 0 ? 'Đóng' : 'Hủy'}
            </Button>
            {failed.length === 0 && (
              <Button className="flex-1 md:flex-none" loading={review.isPending} onClick={send}>
                {status === 'rejected' ? 'Từ chối' : 'Duyệt'}
              </Button>
            )}
          </div>
        </DrawerFooter>
      </Drawer>
    </>
  );
}
