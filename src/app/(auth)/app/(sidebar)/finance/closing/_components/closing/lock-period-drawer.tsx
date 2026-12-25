'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { lockPeriod } from '@/actions';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { UnmatchedPurchasesPanel, useUnmatchedConfirm } from '@/components/finance/period-lock';
import { SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import { getErrorCode, showErrorToast, showSuccessToast } from '@/utils';

interface Props {
  year: number;
  month: number | null;
  initialNote: string;
  onClose: () => void;
  onLocked: () => Promise<void> | void;
}

/** Lỗi cho biết điều kiện của kỳ đã đổi so với lúc mở ngăn kéo */
const RECHECK_CODES = [
  'PERIOD_HAS_UNMATCHED_PURCHASES',
  'PERIOD_HAS_INVENTORY_MISMATCH',
  'PERIOD_LAST_DAY_CONFIRM_REQUIRED',
  'PERIOD_NOT_ENDED',
];

function LockForm({ year, month, initialNote, onClose, onLocked }: Omit<Props, 'month'> & { month: number }) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const check = useUnmatchedConfirm(year, [month], note, 'lock');
  const { noteRequired, ready } = check;

  const submit = async () => {
    setSaving(true);
    try {
      await lockPeriod({
        year,
        month,
        note: note.trim() || undefined,
        ...check.payload,
      });
      showSuccessToast(`Đã khóa sổ kế toán tháng ${month}/${year}`);
      await onLocked();
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể khóa kỳ kế toán');
      if (RECHECK_CODES.includes(getErrorCode(err) ?? '')) await check.refetch();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <p className="text-sm text-slate-600">
            Sau khi khóa kỳ, mọi thao tác ghi sổ hoặc hủy ghi sổ trong tháng này sẽ bị chặn để bảo vệ số liệu báo cáo.
          </p>
          <UnmatchedPurchasesPanel check={check} onClose={onClose} />
          <Textarea
            label={noteRequired ? `Ghi chú xác nhận (tối thiểu ${SETTLEMENT_NOTE_MIN_REASON} ký tự) *` : 'Ghi chú'}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={saving}
            fullWidth
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button icon={<Lock size={16} />} loading={saving} disabled={!ready} onClick={submit} className="flex-1 md:flex-none">
            Xác nhận Khóa kỳ
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function LockPeriodDrawer({ month, ...props }: Props) {
  const title = `Khóa kỳ kế toán Tháng ${month ?? ''}/${props.year}`;
  return (
    <Drawer isOpen={month !== null} onClose={props.onClose} label={title}>
      <DrawerHeader compact title={title} onClose={props.onClose} />
      {month !== null && <LockForm key={month} month={month} {...props} />}
    </Drawer>
  );
}
