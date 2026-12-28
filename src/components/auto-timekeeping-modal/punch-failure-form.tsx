'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { createPunchFailure } from '@/actions';
import { Button, Chip, DrawerBody, DrawerFooter } from '@/components-remake';
import { ATTENDANCE_REASON_LABELS, PUNCH_FAILURE_REASONS } from '@/config/attendance';
import { useCan } from '@/hooks';
import type { AttendanceReasonCode } from '@/types';
import { canRetryPunchFailure, savePendingPunchFailure } from '@/utils/pending-punch-failure';

interface Props {
  workShiftId: number;
  /** Lỗi app vừa gặp: chọn sẵn */
  suggested: AttendanceReasonCode | null;
  onBack: () => void;
  onDone: () => void;
}

// "Không chấm được": ghi lý do rồi cho vào app. Mất mạng cũng cho vào, máy tự gửi lại sau.
export function PunchFailureForm({ workShiftId, suggested, onBack, onDone }: Props) {
  const { me } = useCan();
  const [reason, setReason] = useState<AttendanceReasonCode | null>(suggested);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!reason) return;
    setSending(true);
    const payload = { workShiftId, reasonCode: reason, occurredAt: new Date().toISOString() };
    try {
      await createPunchFailure(payload);
    } catch (e) {
      if (me && canRetryPunchFailure(e)) savePendingPunchFailure(me.user.id, payload);
    }
    toast.success('Đã ghi nhận. Bạn vẫn chấm công lại được trong ca.');
    onDone();
  };

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-5">
          <div>
            <h3 className="font-heading text-base font-semibold text-slate-900">Vì sao chưa chấm được?</h3>
            <p className="mt-1 text-sm text-slate-600">Nếu cả ca không chấm được, hôm sau bạn gửi giải trình, giờ vào gợi ý là lúc này.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PUNCH_FAILURE_REASONS.map((code) => (
              <Chip key={code} selected={reason === code} onClick={() => setReason(code)}>
                {ATTENDANCE_REASON_LABELS[code]}
              </Chip>
            ))}
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex gap-2">
          <Button variant="outline" disabled={sending} onClick={onBack}>
            Quay lại
          </Button>
          <Button className="flex-1" disabled={!reason} loading={sending} onClick={() => void send()}>
            Vào ứng dụng
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
