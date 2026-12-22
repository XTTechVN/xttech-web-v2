'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellOff, Check } from 'lucide-react';
import { clearChatMute, setChatMute } from '@/actions/chat';
import { CONVERSATIONS_KEY } from '@/utils/chat-cache';
import { isMuted, MUTE_OFF, MUTE_OPTIONS, muteUntilText } from '@/utils/chat-mute';
import { showErrorToast } from '@/utils/error';
import { cn } from '@/utils/cn';
import type { ChatConversationView, ChatMuteDuration } from '@/types';
import { InfoCard, InfoRow } from './info-parts';

const OPTIONS = [{ value: MUTE_OFF, label: 'Bật thông báo' }, ...MUTE_OPTIONS];

/** Hàng "Tắt thông báo" (riêng mình): bấm để mở danh sách thời hạn 15 phút … vĩnh viễn; chọn xong tự thu lại */
export function MuteSelect({ conversation, className }: { conversation: ChatConversationView; className?: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const muted = isMuted(conversation);
  const current = muted ? conversation.muteDuration! : MUTE_OFF;

  const change = useMutation({
    mutationFn: async (value: string): Promise<{ duration: ChatMuteDuration | null; mutedUntil: string | null }> => {
      if (value === MUTE_OFF) {
        await clearChatMute(conversation.id);
        return { duration: null, mutedUntil: null };
      }
      return setChatMute(conversation.id, value as ChatMuteDuration).then((r) => ({ duration: r.duration, mutedUntil: r.mutedUntil }));
    },
    onSuccess: ({ duration, mutedUntil }) => {
      queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === conversation.id ? { ...c, muteDuration: duration, mutedUntil } : c)));
      setOpen(false);
    },
    onError: (error) => showErrorToast(error, 'Không đổi được cài đặt thông báo'),
  });

  return (
    <InfoCard className={className}>
      <InfoRow
        icon={muted ? <BellOff size={18} /> : <Bell size={18} />}
        label={muted ? 'Đang tắt thông báo' : 'Tắt thông báo'}
        value={muted ? muteUntilText(conversation) : undefined}
        chevron
        expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            key="options"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden !border-t-slate-200/80"
            role="listbox"
            aria-label="Thời hạn tắt thông báo"
          >
            {OPTIONS.map((o) => (
              <li key={o.value} role="option" aria-selected={o.value === current}>
                <button
                  type="button"
                  disabled={change.isPending}
                  onClick={() => (o.value === current ? setOpen(false) : change.mutate(o.value))}
                  className={cn(
                    'flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 py-2 pl-11 pr-3 text-left text-sm transition active:bg-slate-200 disabled:opacity-60 md:hover:bg-slate-200/70',
                    o.value === current ? 'font-medium text-primary' : 'text-slate-800',
                  )}
                >
                  {o.label}
                  {o.value === current && <Check size={16} aria-hidden />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </InfoCard>
  );
}
