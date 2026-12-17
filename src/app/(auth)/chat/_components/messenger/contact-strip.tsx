'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getChatContacts } from '@/actions/chat';
import { Avatar } from '@/components';
import { useCan } from '@/hooks';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatContact } from '@/types';

interface Props {
  meId: string;
  onlineIds: Set<string>;
  onPick: (contact: ChatContact) => Promise<void>;
}

/** Dải cuộn ngang những người có thể nhắn: ảnh, tên, chấm xanh khi đang hoạt động, xám khi không. Bấm để mở cuộc trò chuyện */
export function ContactStrip({ meId, onlineIds, onPick }: Props) {
  const { can, isReady } = useCan();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Cùng khóa với ngăn kéo "Cuộc trò chuyện mới" khi chưa tìm kiếm nên dùng chung bộ nhớ đệm
  const contacts = useQuery({
    queryKey: ['chat', 'contacts', ''],
    queryFn: () => getChatContacts(),
    enabled: isReady && can('chat:create'),
  });

  // Người đang hoạt động lên trước; người chưa kích hoạt chat không nhắn được nên không hiện
  const items = useMemo(() => {
    const list = (contacts.data ?? []).filter((c) => c.id !== meId && !!c.publicKey);
    return [...list.filter((c) => onlineIds.has(c.id)), ...list.filter((c) => !onlineIds.has(c.id))];
  }, [contacts.data, meId, onlineIds]);

  if (items.length === 0) return null;

  const pick = async (contact: ChatContact) => {
    setBusyId(contact.id);
    setError('');
    try {
      await onPick(contact);
    } catch {
      setError('Không mở được cuộc trò chuyện. Thử lại sau.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mb-2">
      <ul className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Người có thể nhắn tin">
        {items.map((contact) => {
          const name = contact.fullName || 'Người dùng';
          const online = onlineIds.has(contact.id);
          return (
            <li key={contact.id} className="flex-none">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void pick(contact)}
                aria-label={`${name}, ${online ? 'đang hoạt động' : 'không hoạt động'}`}
                className="flex min-h-[44px] w-16 flex-col items-center gap-1 rounded-control px-1 py-1.5 active:bg-slate-100 disabled:opacity-60 md:hover:bg-slate-50"
              >
                <Avatar src={contact.avatar ? getFileUrl(contact.avatar) : undefined} name={name} size="lg" status={online ? 'online' : 'offline'} />
                <span className={cn('w-full truncate text-center text-xs', online ? 'font-medium text-slate-900' : 'text-slate-600')}>{name.trim().split(/\s+/).pop()}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
