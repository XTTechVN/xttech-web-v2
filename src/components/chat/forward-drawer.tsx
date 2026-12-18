'use client';

import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { Avatar } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, SearchField } from '@/components-remake';
import { applyMessage } from '@/utils/chat-cache';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { forwardMessage } from '@/utils/chat-forward';
import { fold } from '@/utils/chat-rich';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView, ChatMessageView } from '@/types';

interface Props {
  /** Tin cần chuyển tiếp; null = đóng */
  message: ChatMessageView | null;
  conversations: ChatConversationView[];
  meId: string;
  onClose: () => void;
}

/** Chọn một hoặc nhiều cuộc trò chuyện để chuyển tiếp tin. Phòng khách và cuộc không đọc được (đã đặt lại mã) không có trong danh sách */
export function ForwardDrawer({ message, conversations, meId, onClose }: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const options = useMemo(() => {
    const q = fold(search.trim());
    return conversations.filter((c) => c.kind !== 'guest' && !!c.wrappedConvKey && (!q || fold(titleOf(c)).includes(q)));
  }, [conversations, search]);

  const toggle = (id: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const close = () => {
    if (busy) return;
    setPicked(new Set());
    setSearch('');
    setError('');
    onClose();
  };

  const submit = async () => {
    if (!message || picked.size === 0 || busy) return;
    setBusy(true);
    setError('');
    const failed = new Set<number>();
    for (const target of conversations.filter((c) => picked.has(c.id))) {
      try {
        applyMessage(queryClient, target, await forwardMessage(message, target, meId), meId, false);
      } catch {
        failed.add(target.id);
      }
    }
    setBusy(false);
    if (failed.size === 0) return close();
    setPicked(failed); // giữ lại các cuộc lỗi để bấm gửi lại
    setError(`Không chuyển tiếp được tới ${failed.size} cuộc trò chuyện. Bấm để thử lại.`);
  };

  return (
    <Drawer isOpen={!!message} onClose={close} label="Chuyển tiếp tin nhắn">
      <DrawerHeader compact title="Chuyển tiếp tin nhắn" onClose={close} />
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-3">
          <p className="line-clamp-2 rounded-control bg-slate-100 px-3 py-2 text-sm text-slate-600 [overflow-wrap:anywhere]">{message?.text ?? ''}</p>
          <SearchField value={search} onChange={setSearch} placeholder="Tìm cuộc trò chuyện" label="Tìm cuộc trò chuyện" className="md:max-w-none" />
          <ul className="flex flex-col">
            {options.map((c) => {
              const on = picked.has(c.id);
              const src = avatarOf(c);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => toggle(c.id)} aria-pressed={on} disabled={busy} className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-control px-1 py-2 text-left active:bg-slate-50 md:hover:bg-slate-50">
                    <Avatar src={src ? getFileUrl(src) : undefined} name={titleOf(c)} size="md" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{titleOf(c)}</span>
                    <span className={cn('flex size-6 flex-none items-center justify-center rounded-full border', on ? 'border-primary bg-primary text-white' : 'border-slate-300')}>{on && <Check size={14} aria-hidden />}</span>
                  </button>
                </li>
              );
            })}
            {options.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Không có cuộc trò chuyện phù hợp</li>}
          </ul>
        </div>
      </DrawerBody>
      <DrawerFooter>
        {error && (
          <p role="alert" className="mb-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={picked.size === 0} loading={busy} onClick={submit}>
          {picked.size > 0 ? `Gửi tới ${picked.size} cuộc trò chuyện` : 'Chọn nơi gửi'}
        </Button>
      </DrawerFooter>
    </Drawer>
  );
}
