import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { CONVERSATIONS_KEY } from '@/utils/chat-conversation';
import { previewText } from '@/utils/chat-rich';
import type { ChatConversation, ChatConversationView, ChatMessageView, ChatSocketEvent } from '@/types';

export { CONVERSATIONS_KEY, KEYS_KEY } from '@/utils/chat-conversation';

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
      preview: previewText(message),
      lastMessageAt: message.createdAt,
      unreadCount: incoming ? known.unreadCount + 1 : known.unreadCount,
    };
    return [updated, ...list.filter((c) => c.id !== conv.id)];
  });
};

export const clearUnread = (queryClient: QueryClient, conversationId: number) =>
  queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) => list?.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)));

/** Tin đã sửa hoặc thu hồi: thay đúng tin đó trong khung tin và dòng xem trước của danh sách */
export const replaceMessage = (queryClient: QueryClient, conv: ChatConversationView, message: ChatMessageView) => {
  queryClient.setQueryData<InfiniteData<MessagePageView>>(messagesKey(conv), (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map((m) => (m.id === message.id ? message : m)) })) },
  );
  queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) =>
    list?.map((c) => (c.id === conv.id && c.lastMessage?.id === message.id ? { ...c, lastMessage: message, preview: previewText(message) } : c)),
  );
};

/** Gộp biên nhận mới vào danh sách của một cuộc: chỉ tiến lên, không lùi */
export const mergeReceipt = (receipts: ChatConversationView['receipts'], event: Extract<ChatSocketEvent, { type: 'receipt' }>) => {
  const known = receipts.find((r) => r.userId === event.userId);
  const next = { userId: event.userId, deliveredId: Math.max(known?.deliveredId ?? 0, event.deliveredId ?? 0) || null, readId: Math.max(known?.readId ?? 0, event.readId ?? 0) || null };
  return known ? receipts.map((r) => (r.userId === event.userId ? next : r)) : [...receipts, next];
};

/** Có người nhận/xem tới tin nào đó: chỉ tiến lên, không lùi */
export const applyReceipt = (queryClient: QueryClient, event: Extract<ChatSocketEvent, { type: 'receipt' }>) =>
  queryClient.setQueryData<ChatConversationView[]>(CONVERSATIONS_KEY, (list) =>
    list?.map((c) => (c.id === event.conversationId ? { ...c, receipts: mergeReceipt(c.receipts, event) } : c)),
  );
