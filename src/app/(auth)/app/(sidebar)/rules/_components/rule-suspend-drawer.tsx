'use client';

import { useState } from 'react';
import { Textarea } from '@/components';
import { Button, DrawerBody, DrawerFooter, DrawerHeader, SideDrawer } from '@/components-remake';
import type { DocumentItem } from '@/types';

interface Props {
  document: DocumentItem | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const REASON_MAX = 500;

// Tạm ngừng ban hành: bắt buộc nhập lý do
export function RuleSuspendDrawer({ document: doc, pending, onClose, onConfirm }: Props) {
  const [reason, setReason] = useState('');
  const trimmed = reason.trim();

  return (
    <SideDrawer isOpen={!!doc} onClose={onClose} label="Tạm ngừng ban hành">
      <DrawerHeader compact title="Tạm ngừng ban hành" onClose={onClose} />
      <DrawerBody>
        <div className="flex w-full flex-col gap-4 py-4 md:w-96">
          <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">
            <strong className="font-semibold text-slate-900">{doc?.title}</strong>
          </p>
          <p className="text-sm text-amber-800">Người nhận sẽ không xem được văn bản cho đến khi ban hành lại.</p>
          <div>
            <Textarea
              label="Lý do tạm ngừng *"
              rows={4}
              fullWidth
              maxLength={REASON_MAX}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ví dụ: cần sửa lại mức áp dụng tại Điều 3"
            />
            <p className="mt-1 text-right text-xs tabular-nums text-slate-500">
              {reason.length}/{REASON_MAX}
            </p>
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <Button loading={pending} disabled={!trimmed} className="w-full" onClick={() => onConfirm(trimmed)}>
          Tạm ngừng
        </Button>
      </DrawerFooter>
    </SideDrawer>
  );
}
