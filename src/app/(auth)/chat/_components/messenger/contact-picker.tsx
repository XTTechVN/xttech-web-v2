'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { getChatContacts } from '@/actions/chat';
import { Avatar } from '@/components';
import { SearchField, TabState } from '@/components-remake';
import { useCan } from '@/hooks';
import useDebounce from '@/hooks/use-debounce';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatContact } from '@/types';

interface Props {
  enabled: boolean;
  picked: Map<string, ChatContact>;
  onToggle: (contact: ChatContact) => void;
  disabled?: boolean;
  /** Người đã ở trong nhóm: hiện nhưng không chọn được */
  excludeIds?: ReadonlySet<string>;
}

/** Danh sách chọn nhiều người từ danh bạ chat, dùng cho tạo nhóm và thêm thành viên */
export function ContactPicker({ enabled, picked, onToggle, disabled, excludeIds }: Props) {
  const { isReady } = useCan();
  const [search, setSearch] = useState('');
  const term = useDebounce(search, 250).trim();
  const contacts = useQuery({
    queryKey: ['chat', 'contacts', term],
    queryFn: () => getChatContacts(term || undefined),
    enabled: enabled && isReady,
  });
  const items = contacts.data ?? [];

  return (
    <>
      <SearchField value={search} onChange={setSearch} placeholder="Tìm theo tên" label="Tìm người để thêm vào nhóm" />
      <TabState loading={contacts.isLoading} error={contacts.isError} onRetry={() => contacts.refetch()} empty={items.length === 0} emptyText="Không tìm thấy ai.">
        <ul className="flex flex-col">
          {items.map((contact) => {
            const label = contact.fullName || 'Người dùng';
            const active = picked.has(contact.id);
            const already = excludeIds?.has(contact.id) ?? false;
            const usable = !!contact.publicKey && !already;
            return (
              <li key={contact.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={active}
                  disabled={!usable || disabled}
                  onClick={() => onToggle(contact)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-control px-2 py-2 text-left active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 md:hover:bg-slate-50"
                >
                  <Avatar src={contact.avatar ? getFileUrl(contact.avatar) : undefined} name={label} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{label}</span>
                    {already && <span className="block text-xs text-slate-500">Đã ở trong nhóm</span>}
                    {!already && !contact.publicKey && <span className="block text-xs text-slate-500">Chưa kích hoạt chat</span>}
                  </span>
                  <span
                    aria-hidden
                    className={cn('flex size-5 flex-none items-center justify-center rounded border', active ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-white')}
                  >
                    {active && <Check size={14} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </TabState>
    </>
  );
}
