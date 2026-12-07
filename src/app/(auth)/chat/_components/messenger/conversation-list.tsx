'use client';

import { useMemo, useState } from 'react';
import { Avatar, Badge } from '@/components';
import { SearchField, TabState } from '@/components-remake';
import useDebounce from '@/hooks/use-debounce';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';
import { avatarOf, titleOf } from '../../_utils/conversation-meta';
import { listTime } from '@/utils/chat-format';

interface Props {
  conversations: ChatConversationView[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Người đang online: chấm xanh ở ảnh của cuộc 1-1 */
  onlineIds: Set<string>;
}

const previewOf = (conv: ChatConversationView) => {
  if (!conv.lastMessage) return 'Chưa có tin nhắn';
  return conv.preview ?? 'Không đọc được tin nhắn';
};

export function ConversationList({ conversations, loading, error, onRetry, selectedId, onSelect, onlineIds }: Props) {
  const [search, setSearch] = useState('');
  const term = useDebounce(search, 250).trim().toLowerCase();
  const items = useMemo(
    () => (term ? conversations.filter((c) => titleOf(c).toLowerCase().includes(term)) : conversations),
    [conversations, term],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-none px-3 pb-2">
        <SearchField value={search} onChange={setSearch} placeholder="Tìm theo tên" label="Tìm cuộc trò chuyện theo tên" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        <TabState
          loading={loading}
          error={error}
          onRetry={onRetry}
          empty={items.length === 0}
          emptyText={term ? 'Không có cuộc trò chuyện nào khớp.' : 'Chưa có cuộc trò chuyện. Bấm + để bắt đầu.'}
        >
          <ul className="flex flex-col gap-0.5">
            {items.map((conv) => {
              const name = titleOf(conv);
              const avatar = avatarOf(conv);
              const unread = conv.unreadCount > 0;
              const online = conv.kind === 'direct' && !!conv.peer && onlineIds.has(conv.peer.id);
              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    aria-current={conv.id === selectedId ? 'true' : undefined}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-control px-2 py-3 text-left transition active:bg-slate-100 md:hover:bg-slate-50',
                      conv.id === selectedId && 'bg-primary/10 md:hover:bg-primary/10',
                    )}
                  >
                    <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="lg" status={online ? 'online' : undefined} />
                    <span className="min-w-0 flex-1">
                      {online && <span className="sr-only">Đang hoạt động. </span>}
                      <span className="flex items-baseline gap-2">
                        <span className={cn('min-w-0 flex-1 truncate text-sm text-slate-900', unread ? 'font-semibold' : 'font-medium')}>{name}</span>
                        <span className="flex-none text-xs tabular-nums text-slate-500">{listTime(conv.lastMessageAt)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={cn('min-w-0 flex-1 truncate text-sm', unread ? 'font-medium text-slate-900' : 'text-slate-600')}>{previewOf(conv)}</span>
                        {unread && (
                          <Badge variant="primary" size="sm" pill>
                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                          </Badge>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </TabState>
      </div>
    </div>
  );
}
