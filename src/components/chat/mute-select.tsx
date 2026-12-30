'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff } from 'lucide-react';
import { clearChatMute, setChatMute } from '@/actions/chat';
import { CONVERSATIONS_KEY } from '@/utils/chat-cache';
import { isMuted, MUTE_OFF, muteUntilText } from '@/utils/chat-mute';
import { showErrorToast } from '@/utils/error';
import { cn } from '@/utils/cn';
import type { ChatConversationView, ChatMuteDuration } from '@/types';
import { InfoCard, InfoRow } from './info-parts';
import { MuteDialog } from './mute-dialog';
import { TILE, TILE_CIRCLE, TILE_ICON } from './info-tile';

/** Hàng "Tắt thông báo" (riêng mình): chưa tắt thì bấm để mở hộp chọn thời hạn, đang tắt thì bấm để bật lại ngay */
export function MuteSelect({ conversation, className, tile }: { conversation: ChatConversationView; className?: string; /** Ô tròn trên hàng thao tác thay vì một hàng ngang */ tile?: boolean }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const muted = isMuted(conversation);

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

  const toggle = () => {
    if (change.isPending) return;
    if (muted) change.mutate(MUTE_OFF);
    else setOpen(true);
  };
  const dialog = <MuteDialog isOpen={open} pending={change.isPending} onClose={() => setOpen(false)} onConfirm={(duration) => change.mutate(duration)} />;

  if (tile) {
    const Icon = muted ? BellOff : Bell;
    return (
      <>
        <button type="button" onClick={toggle} title={muted ? `Đang tắt · ${muteUntilText(conversation)}` : undefined} className={TILE}>
          <span className={cn(TILE_CIRCLE, muted && 'bg-primary/10 text-primary')}>
            <Icon {...TILE_ICON} />
          </span>
          {muted ? 'Bật thông báo' : 'Tắt thông báo'}
        </button>
        {dialog}
      </>
    );
  }

  return (
    <InfoCard className={className}>
      <InfoRow
        icon={muted ? <BellOff size={18} /> : <Bell size={18} />}
        label={muted ? 'Bật thông báo' : 'Tắt thông báo'}
        hint={muted ? `Đang tắt · ${muteUntilText(conversation)}` : undefined}
        chevron={!muted}
        onClick={toggle}
      />
      {dialog}
    </InfoCard>
  );
}
