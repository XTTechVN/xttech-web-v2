// Tin có tệp đang gửi (chỉ trong bộ nhớ). Hàng đợi nằm ở utils/chat-outbox; store này nối nó với API, bộ nhớ đệm tin và giao diện
import { create } from 'zustand';
import { chatErrorCode, getChatMessages, sendChatMessage } from '@/actions/chat';
import { applyMessage, CONVERSATIONS_KEY } from '@/utils/chat-cache';
import { encryptForSend, toMessageView } from '@/utils/chat-decrypt';
import { fileErrorText } from '@/utils/chat-file';
import { createOutbox, type OutboxInput, type OutboxItem } from '@/utils/chat-outbox';
import { withRich } from '@/utils/chat-rich';
import { sendUploadedFile } from '@/utils/chat-send-file';
import queryClient from '@/utils/query';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import type { ChatConversationView, ChatMessageView } from '@/types';

export const useChatOutboxStore = create<{ items: OutboxItem[]; progress: Record<number, number> }>()(() => ({ items: [], progress: {} }));

// Người gửi và cuộc trò chuyện lúc bấm Gửi; khi tạo tin thì ưu tiên bản mới nhất trong bộ nhớ đệm (khóa có thể đã đổi)
let senderId = '';
const conversations = new Map<number, ChatConversationView>();

const conversationOf = (id: number): ChatConversationView => {
  const conversation = queryClient.getQueryData<ChatConversationView[]>(CONVERSATIONS_KEY)?.find((c) => c.id === id) ?? conversations.get(id);
  if (!conversation) throw new Error('Không tìm thấy cuộc trò chuyện');
  return conversation;
};

const outbox = createOutbox<ChatMessageView>({
  post: async (conversationId, text, attachmentId) => {
    const conversation = conversationOf(conversationId);
    const message =
      attachmentId !== null
        ? await sendUploadedFile(conversation, senderId, { attachmentId, text })
        : withRich({ ...(await sendChatMessage(conversationId, await encryptForSend(conversation, senderId, text))), text });
    applyMessage(queryClient, conversation, message, senderId, true);
    return message;
  },
  findSent: async (conversationId, attachmentId) => {
    const conversation = conversationOf(conversationId);
    const found = (await getChatMessages(conversationId, undefined, 50, true)).items.find((m) => m.attachmentId === attachmentId);
    if (!found) return null;
    const message = await toMessageView(conversation, found);
    applyMessage(queryClient, conversation, message, senderId, true);
    return message;
  },
  isAttachmentRejected: (error) => chatErrorCode(error) === 'CHAT_ATTACHMENT_INVALID',
  errorText: (error, kind) => (kind === 'text' ? 'Gửi lỗi, thử lại sau.' : fileErrorText(chatErrorCode(error))),
  lastMessageId: (conversationId) => conversationOf(conversationId).lastMessage?.id ?? 0,
  onChange: (items) => useChatOutboxStore.setState(items.length ? { items } : { items, progress: {} }),
  onProgress: (localId, percent) => useChatOutboxStore.setState(({ progress }) => ({ progress: { ...progress, [localId]: percent } })),
});

// Đang gửi dở mà đóng hoặc tải lại trang thì trình duyệt hỏi lại
const warnBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
useChatOutboxStore.subscribe(({ items }, prev) => {
  if (typeof window === 'undefined' || !items.length === !prev.items.length) return;
  if (items.length) window.addEventListener('beforeunload', warnBeforeUnload);
  else window.removeEventListener('beforeunload', warnBeforeUnload);
});

// Khóa chat hoặc đăng xuất: hủy mọi thứ đang gửi
useChatKeysStore.subscribe(({ privateKey }) => {
  if (privateKey) return;
  outbox.clear();
  conversations.clear();
  senderId = '';
});

/** Xếp tệp và chữ vào hàng gửi của một cuộc trò chuyện */
export const queueChatMessages = (conversation: ChatConversationView, meId: string, inputs: OutboxInput<ChatMessageView>[]): void => {
  senderId = meId;
  conversations.set(conversation.id, conversation);
  outbox.enqueue(inputs);
};

export const removeQueuedMessage = outbox.remove;
export const retryQueuedMessage = outbox.retry;
export const confirmQueuedMessage = outbox.confirm;
