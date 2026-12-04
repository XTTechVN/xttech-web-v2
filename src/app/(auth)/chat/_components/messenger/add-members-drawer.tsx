'use client';

import { useState } from 'react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { useCan } from '@/hooks';
import type { ChatContact } from '@/types';
import { ContactPicker } from './contact-picker';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Người đã trong nhóm (không gồm mình), để không chọn lại */
  existingIds: ReadonlySet<string>;
  onAdd: (members: ChatContact[]) => Promise<void>;
}

export function AddMembersDrawer({ isOpen, onClose, existingIds, onAdd }: Props) {
  const { can } = useCan();
  const allowed = can('chat:create_group') && can('chat:create');
  const [picked, setPicked] = useState<Map<string, ChatContact>>(new Map());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (contact: ChatContact) =>
    setPicked((prev) => {
      const next = new Map(prev);
      if (!next.delete(contact.id)) next.set(contact.id, contact);
      return next;
    });

  const submit = async () => {
    if (picked.size === 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      await onAdd([...picked.values()]);
      setPicked(new Map());
    } catch {
      setError('Không thêm được thành viên. Thử lại sau.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Thêm thành viên">
      <DrawerHeader compact title="Thêm thành viên" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <p className="text-xs text-slate-500">
            Người mới đọc được cả tin cũ của nhóm.{picked.size > 0 && ` Đã chọn ${picked.size}.`}
          </p>
          <ContactPicker enabled={isOpen && allowed} picked={picked} onToggle={toggle} disabled={busy} excludeIds={existingIds} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
        <Button className="w-full" disabled={picked.size === 0} loading={busy} onClick={submit}>
          {picked.size > 0 ? `Thêm ${picked.size} người` : 'Thêm'}
        </Button>
      </DrawerFooter>
    </Drawer>
  );
}
