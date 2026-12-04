'use client';

import { useState } from 'react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { useCan } from '@/hooks';
import type { ChatContact } from '@/types';
import { ContactPicker } from './contact-picker';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, members: ChatContact[]) => Promise<void>;
}

const MIN_OTHERS = 2;
const NAME_MAX = 100;

export function NewGroupDrawer({ isOpen, onClose, onCreate }: Props) {
  const { can } = useCan();
  const allowed = can('chat:create_group') && can('chat:create');
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<Map<string, ChatContact>>(new Map());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (contact: ChatContact) =>
    setPicked((prev) => {
      const next = new Map(prev);
      if (!next.delete(contact.id)) next.set(contact.id, contact);
      return next;
    });

  const trimmed = name.trim();
  const ready = trimmed.length > 0 && picked.size >= MIN_OTHERS;

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCreate(trimmed, [...picked.values()]);
      setName('');
      setPicked(new Map());
    } catch {
      setError('Không tạo được nhóm. Thử lại sau.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Tạo nhóm chat">
      <DrawerHeader compact title="Tạo nhóm chat" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <Input label="Tên nhóm" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} autoComplete="off" fullWidth />
          <p className="text-xs text-slate-500">
            Chọn ít nhất {MIN_OTHERS} người{picked.size > 0 && ` · đã chọn ${picked.size}`}
          </p>
          <ContactPicker enabled={isOpen && allowed} picked={picked} onToggle={toggle} disabled={busy} />
        </div>
      </DrawerBody>
      <DrawerFooter>
        {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
        <Button className="w-full" disabled={!ready} loading={busy} onClick={submit}>
          Tạo nhóm
        </Button>
      </DrawerFooter>
    </Drawer>
  );
}
