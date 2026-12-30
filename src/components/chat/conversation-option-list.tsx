'use client';

import { Check, Loader2 } from 'lucide-react';
import { Avatar } from '@/components';
import { SearchField, Tag } from '@/components-remake';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { fold } from '@/utils/chat-rich';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';

interface Props {
  /** Các cuộc được phép chọn: nơi gọi tự lọc (phòng khách, cuộc không đọc được); ở đây chỉ lọc theo ô tìm */
  conversations: ChatConversationView[];
  search: string;
  onSearch: (value: string) => void;
  onPick: (conversation: ChatConversationView) => void;
  disabled?: boolean;
  /** Có thì chọn được nhiều cuộc (hiện ô đánh dấu); bỏ trống thì bấm là chọn luôn */
  picked?: ReadonlySet<number>;
  /** Cuộc đang xử lý sau khi bấm */
  loadingId?: number | null;
}

/** Ô tìm + danh sách cuộc trò chuyện để chọn nơi gửi */
export function ConversationOptionList({ conversations, search, onSearch, onPick, disabled, picked, loadingId }: Props) {
  const q = fold(search.trim());
  const options = q ? conversations.filter((c) => fold(titleOf(c)).includes(q)) : conversations;
  return (
    <>
      <SearchField value={search} onChange={onSearch} placeholder="Tìm cuộc trò chuyện" label="Tìm cuộc trò chuyện" className="md:max-w-none" />
      <ul className="flex flex-col">
        {options.map((c) => {
          const on = picked?.has(c.id);
          const src = avatarOf(c);
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onPick(c)} aria-pressed={picked ? on : undefined} disabled={disabled} className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-control px-1 py-2 text-left active:bg-slate-50 md:hover:bg-slate-50">
                <Avatar src={src ? getFileUrl(src) : undefined} name={titleOf(c)} size="md" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{titleOf(c)}</span>
                {/* Người ngoài doanh nghiệp đọc được tin ở phòng này */}
                {c.kind === 'guest' && <Tag tone="amber" className="flex-none">Có khách</Tag>}
                {picked && <span className={cn('flex size-6 flex-none items-center justify-center rounded-full border', on ? 'border-primary bg-primary text-white' : 'border-slate-300')}>{on && <Check size={14} aria-hidden />}</span>}
                {loadingId === c.id && <Loader2 size={18} aria-hidden className="flex-none animate-spin text-primary" />}
              </button>
            </li>
          );
        })}
        {options.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Không có cuộc trò chuyện phù hợp</li>}
      </ul>
    </>
  );
}
