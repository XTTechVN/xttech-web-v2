'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, IconAction } from '@/components-remake';
import type { Holiday } from '@/types';
import { HOLIDAY_FORM_ID, HolidayForm } from './holiday-form';

interface Props {
  isOpen: boolean;
  /** null = thêm mới */
  holiday: Holiday | null;
  /** Không truyền = không có quyền xóa */
  onDelete?: (h: Holiday) => void;
  onClose: () => void;
}

export function HolidayFormDrawer({ isOpen, holiday, onDelete, onClose }: Props) {
  const [pending, setPending] = useState(false);
  const title = holiday ? 'Sửa ngày nghỉ lễ' : 'Thêm ngày nghỉ lễ';

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title}>
      <DrawerHeader
        compact
        title={title}
        onClose={onClose}
        actions={
          holiday && onDelete ? (
            <IconAction label="Xóa" danger onClick={() => onDelete(holiday)}>
              <Trash2 size={16} />
            </IconAction>
          ) : undefined
        }
      />
      <DrawerBody>
        <div className="pt-4">
          {isOpen && <HolidayForm key={holiday?.id ?? 'new'} initial={holiday} onDone={onClose} onPendingChange={setPending} />}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form={HOLIDAY_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
            Lưu
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
