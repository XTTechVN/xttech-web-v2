'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { getChatMessages } from '@/actions/chat';
import { useMeStore } from '@/stores';
import type { ChatConversationView } from '@/types';
import { hasFile, SharedMediaView, useAttachmentPages } from './shared-media-view';
import { messagesKey, type MessagePageView } from '@/utils/chat-cache';
import { toMessageView } from '@/utils/chat-decrypt';

const PAGE = 50;

/**
 * Ảnh và tệp của cuộc trò chuyện lấy thẳng từ máy chủ theo trang (chỉ tin có đính kèm), không phụ thuộc đã cuộn tới tin đó hay chưa.
 * Loại tệp nằm trong nội dung đã mã hóa nên máy chủ không tách được ảnh với tệp: phân loại ở máy sau khi giải mã.
 * Liên kết chỉ tính các tin đã tải ở khung chat (đọc chung bộ nhớ đệm, không gọi thêm API).
 */
export function SharedMedia({ conversation }: { conversation: ChatConversationView }) {
  // Chỉ đọc bộ nhớ đệm của khung chat (không đăng ký truy vấn riêng để khỏi tranh `queryFn` với useInfiniteQuery cùng khóa)
  const queryClient = useQueryClient();
  const key = messagesKey(conversation);
  const data = useSyncExternalStore(
    (notify) => queryClient.getQueryCache().subscribe(notify),
    () => queryClient.getQueryData<InfiniteData<MessagePageView>>(key),
    () => undefined,
  );
  const messages = useMemo(() => (data?.pages ?? []).flatMap((p) => p.items), [data]);
  const attachments = useAttachmentPages(
    ['chat', 'shared-attachments', conversation.id, conversation.keyVersion, !!conversation.wrappedConvKey],
    async (before) => {
      const page = await getChatMessages(conversation.id, before, PAGE, true);
      const views = await Promise.all(page.items.map((m) => toMessageView(conversation, m)));
      return { hasMore: page.hasMore, cursor: page.items[page.items.length - 1]?.id, items: views.filter(hasFile) };
    },
    !!conversation.wrappedConvKey,
  );
  const meId = useMeStore((s) => s.me?.user?.id);
  const senders = [
    ...(meId ? [{ value: meId, label: 'Bạn' }] : []),
    ...conversation.members.map((m) => ({ value: m.id, label: m.fullName || 'Người dùng' })),
    ...(conversation.peer ? [{ value: conversation.peer.id, label: conversation.peer.fullName || 'Người dùng' }] : []),
    ...conversation.guests.map((g) => ({ value: `g:${g.id}`, label: g.displayName })),
  ];
  return <SharedMediaView messages={messages} attachments={attachments} senders={senders} partial={!!data?.pages[data.pages.length - 1]?.hasMore} />;
}
