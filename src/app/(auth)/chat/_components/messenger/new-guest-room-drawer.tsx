'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}

const NAME_MAX = 100;

export function NewGuestRoomDrawer({ isOpen, onClose, onCreate }: Props) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const trimmed = name.trim();

  const submit = async () => {
    if (!trimmed || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate(trimmed);
      setName('');
    } catch {
      setError('Không tạo được phòng. Thử lại sau.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Tạo phòng khách">
      <DrawerHeader compact title="Tạo phòng khách" onClose={onClose} />
      <DrawerBody>
        <form
          className="flex flex-col gap-3 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Input label="Tên phòng (ví dụ tên dự án hoặc tên khách)" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" fullWidth />
          <p className="text-sm text-slate-600">
            Phòng riêng cho khách ngoài công ty, tách khỏi các nhóm nội bộ. Sau khi tạo, bạn mời khách bằng số điện thoại và gửi link cho họ.
          </p>
        </form>
      </DrawerBody>
      <DrawerFooter>
        {error && (
          <p role="alert" className="mb-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={!trimmed} loading={busy} onClick={submit}>
          Tạo phòng
        </Button>
      </DrawerFooter>
    </Drawer>
  );
}
