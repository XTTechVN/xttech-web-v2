'use client';

import { useState } from 'react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { SELF_REPORT_FORM_ID, SelfReportForm } from './self-report-form';
import { TASK_FORM_ID, TaskForm } from './task-form';

/** assign: giao việc · self: nhân viên tự báo cáo việc đã làm */
export type TaskFormMode = 'assign' | 'self';

interface Props {
  mode: TaskFormMode | null;
  onClose: () => void;
}

// Drawer thêm mới (sửa nằm ngay trong drawer chi tiết)
export default function TaskFormDrawer({ mode, onClose }: Props) {
  const [pending, setPending] = useState(false);
  const self = mode === 'self';
  const title = self ? 'Báo cáo việc' : 'Giao việc';

  return (
    <Drawer isOpen={!!mode} onClose={onClose} label={title} width={520}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <div className="pt-4">
          {mode === 'assign' && <TaskForm onDone={onClose} onPendingChange={setPending} />}
          {self && <SelfReportForm onDone={onClose} onPendingChange={setPending} />}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button
            data-guide={self ? undefined : 'task.submit'}
            type="submit"
            form={self ? SELF_REPORT_FORM_ID : TASK_FORM_ID}
            className="flex-1 md:flex-none"
            loading={pending}
          >
            {self ? 'Gửi báo cáo' : 'Giao việc'}
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
