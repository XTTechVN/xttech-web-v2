'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getChatContacts } from '@/actions/chat';
import { Avatar } from '@/components';
import { Drawer, DrawerBody, DrawerHeader, SearchField, TabState } from '@/components-remake';
import { useCan } from '@/hooks';
import useDebounce from '@/hooks/use-debounce';
import { getFileUrl } from '@/utils/string';
import type { ChatContact } from '@/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onPick: (contact: ChatContact) => Promise<void>;
}

export function NewChatDrawer({ isOpen, onClose, onPick }: Props) {
  const { can, isReady } = useCan();
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const term = useDebounce(search, 250).trim();

  const contacts = useQuery({
    queryKey: ['chat', 'contacts', term],
    queryFn: () => getChatContacts(term || undefined),
    enabled: isOpen && isReady && can('chat:create'),
  });

  const pick = async (contact: ChatContact) => {
    setBusyId(contact.id);
    setError('');
    try {
      await onPick(contact);
    } catch {
      setError('Không tạo được cuộc trò chuyện. Thử lại sau.');
    } finally {
      setBusyId(null);
    }
  };

  const items = contacts.data ?? [];
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Cuộc trò chuyện mới">
      <DrawerHeader compact title="Cuộc trò chuyện mới" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <SearchField value={search} onChange={setSearch} placeholder="Tìm theo tên" label="Tìm người để nhắn tin" />
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <TabState loading={contacts.isLoading} error={contacts.isError} onRetry={() => contacts.refetch()} empty={items.length === 0} emptyText="Không tìm thấy ai.">
            <ul className="flex flex-col">
              {items.map((contact) => {
                const name = contact.fullName || 'Người dùng';
                const ready = !!contact.publicKey;
                return (
                  <li key={contact.id}>
                    <button
                      type="button"
                      disabled={!ready || busyId !== null}
                      onClick={() => pick(contact)}
                      className="flex min-h-14 w-full items-center gap-3 rounded-control px-2 py-2 text-left active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 md:hover:bg-slate-50"
                    >
                      <Avatar src={contact.avatar ? getFileUrl(contact.avatar) : undefined} name={name} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{name}</span>
                        {!ready && <span className="block text-xs text-slate-500">Chưa kích hoạt chat</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </TabState>
        </div>
      </DrawerBody>
    </Drawer>
  );
}
