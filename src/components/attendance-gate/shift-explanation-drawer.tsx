'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createExplanations, getMissingShifts } from '@/actions';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState } from '@/components-remake';
import { LeaveFormDrawer, type LeavePreset } from '@/components/leave-form';
import { ATTENDANCE_GATE_KEY, useCan } from '@/hooks';
import { DurationType, type MissingShift } from '@/types';
import { invalidateAdjustmentData, showErrorToast } from '@/utils';
import { ShiftExplanationItem, checkDraft, toDraft, toExplanation, type DraftErrors, type ExplanationDraft } from './shift-explanation-item';

interface Props {
  isOpen: boolean;
  /** Cho vào app khi hệ thống lỗi; lần mở app sau hỏi lại */
  onSkip: () => void;
}

/** Gửi lỗi liên tiếp chừng này lần thì có lối vào app */
const MAX_FAILURES = 2;

const leavePreset = (m: MissingShift): LeavePreset => ({
  date: m.workDate,
  duration: (m.suggestedCheckIn ?? '') < '12:00' ? DurationType.MORNING : DurationType.AFTERNOON,
});

// Form bắt buộc sau khi chấm công: giải trình các ca trước thiếu công, giờ đã điền sẵn theo ca
export function ShiftExplanationDrawer({ isOpen, onSkip }: Props) {
  const { can, me } = useCan();
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<number, ExplanationDraft>>({});
  const [errors, setErrors] = useState<Record<number, DraftErrors>>({});
  const [leave, setLeave] = useState<LeavePreset | null>(null);
  const [failures, setFailures] = useState(0);

  const missing = useQuery({ queryKey: ['attendance-missing', me?.user.id], queryFn: getMissingShifts, enabled: isOpen, staleTime: 0 });
  const items = missing.data ?? [];
  const draftOf = (m: MissingShift) => drafts[m.attendanceId] ?? toDraft(m);

  const send = useMutation({
    mutationFn: () => createExplanations(items.map((m) => toExplanation(m, draftOf(m)))),
    onSuccess: async () => {
      setFailures(0);
      toast.success('Đã gửi giải trình, chờ duyệt');
      invalidateAdjustmentData();
      // Giữ nút ở trạng thái đang gửi tới khi biết không còn ca nào, để không bấm gửi lần hai
      await queryClient.invalidateQueries({ queryKey: [ATTENDANCE_GATE_KEY] }, { cancelRefetch: false });
    },
    onError: (e) => {
      setFailures((n) => n + 1);
      showErrorToast(e, 'Không gửi được giải trình');
      // Có ca vừa được xử lý ở nơi khác: lấy lại danh sách để gửi tiếp phần còn lại
      invalidateAdjustmentData();
    },
  });

  const submit = () => {
    const next = Object.fromEntries(items.map((m) => [m.attendanceId, checkDraft(draftOf(m))]));
    setErrors(next);
    if (Object.values(next).some((e) => Object.keys(e).length > 0)) return void toast.error('Còn thông tin chưa điền đủ');
    send.mutate();
  };

  const change = (m: MissingShift, patch: Partial<ExplanationDraft>) => {
    setDrafts((d) => ({ ...d, [m.attendanceId]: { ...draftOf(m), ...patch } }));
    setErrors((e) => ({ ...e, [m.attendanceId]: {} }));
  };

  // Mỗi ngày một đơn tăng ca: đã thêm ở ca này thì ca khác cùng ngày không thêm nữa
  const overtimeElsewhere = (m: MissingShift) => items.some((o) => o.attendanceId !== m.attendanceId && o.workDate === m.workDate && !!draftOf(o).overtime);
  const canSkip = missing.isError || failures >= MAX_FAILURES || (missing.isSuccess && items.length === 0);

  return (
    <>
      <Drawer isOpen={isOpen} onClose={() => undefined} label="Giải trình ca thiếu công" width={520}>
        <DrawerHeader compact title="Giải trình ca thiếu công" />
        <DrawerBody>
          <div className="flex flex-col gap-3 pt-4">
            <p className="text-sm text-slate-600">Các ca dưới đây chưa đủ giờ chấm công. Giờ đã được điền sẵn theo ca, bạn sửa lại nếu khác thực tế rồi gửi.</p>
            <TabState
              loading={missing.isLoading}
              error={missing.isError}
              onRetry={() => void missing.refetch()}
              empty={items.length === 0}
              emptyText="Không còn ca nào thiếu công."
            >
              {items.map((m) => (
                <ShiftExplanationItem
                  key={m.attendanceId}
                  item={m}
                  draft={draftOf(m)}
                  errors={errors[m.attendanceId] ?? {}}
                  disabled={send.isPending}
                  canAddOvertime={!m.overtime && !overtimeElsewhere(m)}
                  onChange={(patch) => change(m, patch)}
                  onLeave={m.kind === 'absent' && can('leave_request:create') ? () => setLeave(leavePreset(m)) : undefined}
                />
              ))}
            </TabState>
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex gap-2">
            {canSkip && (
              <Button variant="outline" disabled={send.isPending} onClick={onSkip}>
                Để sau
              </Button>
            )}
            <Button className="flex-1" disabled={items.length === 0} loading={send.isPending} onClick={submit}>
              {items.length > 1 ? `Gửi giải trình (${items.length} ca)` : 'Gửi giải trình'}
            </Button>
          </div>
        </DrawerFooter>
      </Drawer>
      <LeaveFormDrawer isOpen={!!leave} preset={leave ?? undefined} onClose={() => setLeave(null)} />
    </>
  );
}
