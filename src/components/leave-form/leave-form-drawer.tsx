'use client';

import { useState } from 'react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { LEAVE_FORM_ID, LeaveForm, type LeavePreset } from './leave-form';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  preset?: LeavePreset;
}

// Drawer tạo đơn nghỉ phép (sửa nằm ngay trong drawer chi tiết)
export function LeaveFormDrawer({ isOpen, onClose, preset }: Props) {
  const [pending, setPending] = useState(false);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Tạo đơn nghỉ phép">
      <DrawerHeader compact title="Tạo đơn nghỉ phép" onClose={onClose} />
      <DrawerBody>
        <div className="pt-4">{isOpen && <LeaveForm preset={preset} onDone={onClose} onPendingChange={setPending} />}</div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button data-guide="leave.submit" type="submit" form={LEAVE_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
            Gửi đơn
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
