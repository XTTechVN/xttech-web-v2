'use client';

import { useMemo, useState } from 'react';
import { BellOff, Pin } from 'lucide-react';
import { Avatar, Badge } from '@/components';
import { SearchField, TabState } from '@/components-remake';
import useDebounce from '@/hooks/use-debounce';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatContact, ChatConversationView } from '@/types';
import { ConversationListSkeleton } from './conversation-list-skeleton';
import { ContactStrip } from './contact-strip';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { listTime } from '@/utils/chat-format';
import { isMuted } from '@/utils/chat-mute';
import { useLongPress } from '@/components/chat/use-long-press';

interface Props {
  conversations: ChatConversationView[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Người đang online: chấm xanh ở ảnh của cuộc 1-1 */
  onlineIds: Set<string>;
  meId: string;
  /** Cuộc trò chuyện đã ghim: lên đầu danh sách */
  pins?: number[];
  /** Có thì hiện dải người có thể nhắn phía trên ô tìm kiếm */
  onPickContact?: (contact: ChatContact) => Promise<void>;
  /** Có thì nhấn giữ một dòng (điện thoại) sẽ gọi hàm này để mở bảng chức năng */
  onLongPress?: (conversation: ChatConversationView) => void;
}

function LongPressItem({ onLong, children }: { onLong?: () => void; children: (handlers: ReturnType<typeof useLongPress>) => React.ReactNode }) {
  const handlers = useLongPress(() => onLong?.(), !!onLong);
  return <>{children(handlers)}</>;
}

const previewOf = (conv: ChatConversationView, meId: string) => {
  if (!conv.lastMessage) return 'Chưa có tin nhắn';
  const text = conv.preview ?? 'Không đọc được tin nhắn';
  // Câu trả lời của APEX đã có tiền tố "APEX: " dù do chính mình đăng
  return conv.lastMessage.senderId === meId && conv.lastMessage.apex?.role !== 'reply' ? `Bạn: ${text}` : text;
};

type Filter = 'all' | 'unread' | 'group';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'unread', label: 'Chưa đọc' },
  { value: 'group', label: 'Nhóm' },
];
const matches = (conv: ChatConversationView, filter: Filter) => filter === 'all' || (filter === 'unread' ? conv.unreadCount > 0 : conv.kind !== 'direct');

export function ConversationList({ conversations, loading, error, onRetry, selectedId, onSelect, onlineIds, meId, pins = [], onPickContact, onLongPress }: Props) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const term = useDebounce(search, 250).trim().toLowerCase();
  const items = useMemo(
    () => {
      const found = conversations.filter((c) => matches(c, filter) && (!term || titleOf(c).toLowerCase().includes(term)));
      // Sắp ổn định: ghim lên trước, giữ nguyên thứ tự theo tin mới trong từng nhóm
      return [...found.filter((c) => pins.includes(c.id)), ...found.filter((c) => !pins.includes(c.id))];
    },
    [conversations, term, filter, pins],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-none px-3 pb-2">
        <SearchField value={search} onChange={setSearch} placeholder="Tìm theo tên" label="Tìm cuộc trò chuyện theo tên" className="md:max-w-none" />
        {onPickContact && (
          <div className="mt-2">
            <ContactStrip meId={meId} onlineIds={onlineIds} onPick={onPickContact} />
          </div>
        )}
        <div className="mt-1 flex gap-1" role="group" aria-label="Lọc cuộc trò chuyện">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                'h-8 rounded-full px-3 text-sm transition active:scale-95',
                filter === f.value ? 'bg-primary/15 font-medium text-primary' : 'text-slate-700 md:hover:bg-slate-100',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {loading && <ConversationListSkeleton />}
        <TabState
          loading={false}
          error={error}
          onRetry={onRetry}
          empty={!loading && items.length === 0}
          emptyText={term || filter !== 'all' ? 'Không có cuộc trò chuyện nào khớp.' : 'Chưa có cuộc trò chuyện. Chọn một người ở trên để bắt đầu.'}
        >
          <ul className="flex flex-col gap-0.5">
            {items.map((conv) => {
              const name = titleOf(conv);
              const avatar = avatarOf(conv);
              const unread = conv.unreadCount > 0;
              const online = conv.kind === 'direct' && !!conv.peer && onlineIds.has(conv.peer.id);
              return (
                <li key={conv.id}>
                  <LongPressItem onLong={onLongPress ? () => onLongPress(conv) : undefined}>
                  {(press) => (
                  <button
                    type="button"
                    {...press}
                    onClick={() => onSelect(conv.id)}
                    aria-current={conv.id === selectedId ? 'true' : undefined}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-control px-2 py-2 text-left transition active:bg-slate-100 md:hover:bg-slate-50',
                      conv.id === selectedId && 'bg-primary/15 md:hover:bg-primary/15',
                      unread && conv.id !== selectedId && 'bg-slate-50',
                    )}
                  >
                    <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="lg" status={online ? 'online' : undefined} />
                    <span className="min-w-0 flex-1">
                      {online && <span className="sr-only">Đang hoạt động. </span>}
                      <span className="flex items-baseline gap-2">
                        <span className={cn('min-w-0 flex-1 truncate text-sm text-slate-900', unread ? 'font-semibold' : 'font-medium')}>{name}</span>
                        {isMuted(conv) && <BellOff size={12} aria-label="Đã tắt thông báo" className="flex-none text-slate-400" />}
                        {pins.includes(conv.id) && <Pin size={12} aria-label="Đã ghim" className="flex-none text-slate-400" />}
                        <span className={cn('flex-none text-xs tabular-nums', unread ? 'font-medium text-primary' : 'text-slate-600')}>{listTime(conv.lastMessageAt)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={cn('min-w-0 flex-1 truncate text-sm', unread ? 'font-medium text-slate-900' : 'text-slate-600')}>{previewOf(conv, meId)}</span>
                        {unread && (
                          <Badge variant="primary" size="sm" pill className="h-5 min-w-5 border-primary bg-primary px-1.5 py-0 text-xs font-semibold tabular-nums leading-none text-white">
                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                          </Badge>
                        )}
                      </span>
                    </span>
                  </button>
                  )}
                  </LongPressItem>
                </li>
              );
            })}
          </ul>
        </TabState>
      </div>
    </div>
  );
}
