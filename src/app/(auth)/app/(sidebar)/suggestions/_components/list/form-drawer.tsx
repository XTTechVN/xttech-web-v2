'use client';

import { useRef, useState } from 'react';
import { Button, ConfirmDiscard, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { SUGGESTION_FORM_ID, SuggestionForm } from './suggestion-form';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

// Drawer gửi đề xuất mới (sửa nằm ngay trong drawer chi tiết)
export default function SuggestionFormDrawer({ isOpen, onClose }: Props) {
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(false);
  const dirty = useRef(false);

  // Đóng form đang nhập dở thì hỏi lại; gửi thành công (onDone) thì đóng thẳng
  const close = () => {
    setAsking(false);
    dirty.current = false;
    onClose();
  };
  const requestClose = () => (dirty.current && !pending ? setAsking(true) : close());

  return (
    <Drawer isOpen={isOpen} onClose={requestClose} label="Gửi đề xuất">
      <DrawerHeader compact title="Gửi đề xuất" onClose={requestClose} />
      <DrawerBody>
        <div className="pt-4">{isOpen && <SuggestionForm onDone={close} onPendingChange={setPending} dirtyRef={dirty} />}</div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={pending} onClick={requestClose}>
            Hủy
          </Button>
          <Button type="submit" form={SUGGESTION_FORM_ID} className="flex-1 md:flex-none" loading={pending}>
            Gửi đề xuất
          </Button>
        </div>
      </DrawerFooter>
      <ConfirmDiscard isOpen={asking} onKeep={() => setAsking(false)} onDiscard={close} />
    </Drawer>
  );
}
