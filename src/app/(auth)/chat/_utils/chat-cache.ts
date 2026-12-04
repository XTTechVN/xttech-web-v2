import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { ChatConversation, ChatConversationView, ChatMessageView } from '@/types';

export const CONVERSATIONS_KEY = ['chat', 'conversations'] as const;
export const KEYS_KEY = ['chat', 'keys'] as const;

export interface MessagePageView {
  items: ChatMessageView[];
  hasMore: boolean;
}

// Khóa theo phiên bản khóa và hộp khóa: đặt lại mã chat đổi khóa thì tải lại và giải mã lại
export const messagesKey = (conv: Pick<ChatConversation, 'id' | 'keyVersion' | 'wrappedConvKey'>) =>
  ['chat', 'messages', conv.id, conv.keyVersion, !!conv.wrappedConvKey] as const;

/** Đưa một tin mới (đã giải mã) vào danh sách cuộc trò chuyện và khung tin; bỏ qua nếu đã có (tin dội lại từ WebSocket) */
export const applyMessage = (queryClient: QueryClient, conv: ChatConversationView, message: ChatMessageView, meId: string, isOpen: boolean) => {
  queryClient.setQueryData<InfiniteData<MessagePageView>>(messagesKey(conv), (data) => {
    if (!data || data.pages.some((page) => page.items.some((m) => m.id === message.id))) return data;
    const [first, ...rest] = data.pages;
    return { ...data, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
  });
  queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) => {
    if (!list) return list;
    const known = list.find((c) => c.id === conv.id);
    if (!known || (known.lastMessage && known.lastMessage.id >= message.id)) return list;
    const incoming = message.senderId !== meId && !isOpen;
    const updated: ChatConversationView = {
      ...known,
      lastMessage: message,
      preview: message.text,
      lastMessageAt: message.createdAt,
      unreadCount: incoming ? known.unreadCount + 1 : known.unreadCount,
    };
    return [updated, ...list.filter((c) => c.id !== conv.id)];
  });
};

export const clearUnread = (queryClient: QueryClient, conversationId: number) =>
  queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)));
