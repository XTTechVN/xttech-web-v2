'use client';

import { useState } from 'react';
import { Modal } from '@/components';
import { Button, Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import { useMediaQuery } from '@/hooks';
import { MUTE_OPTIONS } from '@/utils/chat-mute';
import type { ChatMuteDuration } from '@/types';

interface Props {
  isOpen: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: (duration: ChatMuteDuration) => void;
}

const TITLE = 'Xác nhận';
const DEFAULT_DURATION: ChatMuteDuration = '1h';

// Phần chọn nằm trong hộp thoại nên mỗi lần mở lại bắt đầu từ mặc định
function MuteForm({ pending, onClose, onConfirm, footer: Footer }: Omit<Props, 'isOpen'> & { footer: (props: { children: React.ReactNode }) => React.ReactNode }) {
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  return (
    <>
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-sm text-slate-700">Bạn có chắc muốn tắt thông báo hội thoại này:</legend>
        {MUTE_OPTIONS.map((o) => (
          <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-900 md:min-h-9">
            <input type="radio" name="mute-duration" value={o.value} checked={duration === o.value} onChange={() => setDuration(o.value)} className="size-4 flex-none accent-primary" />
            {o.label}
          </label>
        ))}
      </fieldset>
      <Footer>
        <Button variant="outline" onClick={onClose} disabled={pending}>
          Hủy
        </Button>
        <Button loading={pending} onClick={() => onConfirm(duration)}>
          Đồng ý
        </Button>
      </Footer>
    </>
  );
}

const ModalActions = ({ children }: { children: React.ReactNode }) => <div className="mt-4 flex justify-end gap-3">{children}</div>;
const SheetActions = ({ children }: { children: React.ReactNode }) => <div className="mt-4 grid grid-cols-2 gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children}</div>;

/** Hỏi thời hạn tắt thông báo: hộp thoại giữa màn hình từ 768px, ngăn kéo từ đáy trên điện thoại */
export function MuteDialog({ isOpen, ...form }: Props) {
  const mobile = useMediaQuery({ breakpoint: '767px' });
  if (mobile) {
    return (
      <Drawer sheet isOpen={isOpen} onClose={form.onClose} label={TITLE}>
        <DrawerHeader compact title={TITLE} onClose={form.onClose} />
        <DrawerBody>
          <div className="pt-3">
            <MuteForm {...form} footer={SheetActions} />
          </div>
        </DrawerBody>
      </Drawer>
    );
  }
  return (
    <Modal isOpen={isOpen} onClose={form.onClose} title={TITLE} size="sm" fullScreenMobile={false}>
      <MuteForm {...form} footer={ModalActions} />
    </Modal>
  );
}
