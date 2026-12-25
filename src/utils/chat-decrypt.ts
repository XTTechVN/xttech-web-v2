import { getChatConversations } from '@/actions/chat';
import { getConversationKey, useChatKeysStore } from '@/stores/useChatKeysStore';
import { loadUnlockedChatKey } from '@/utils/chat-key-storage';
import { decryptText, encryptText } from '@/utils/chat-crypto';
import { withCall } from '@/utils/chat-call';
import { withFile } from '@/utils/chat-file';
import { parseRich, previewText, withRich } from '@/utils/chat-rich';
import type { ChatConversation, ChatConversationView, ChatMessage, ChatMessageEdit, ChatMessageView } from '@/types';

type ConvKeyInfo = Pick<ChatConversation, 'id' | 'keyVersion' | 'wrappedConvKey'>;

/** Giải mã một tin ở máy. Tin của phiên bản khóa cũ (trước khi đặt lại mã chat) không giải được: text = null */
export const RECALLED_TEXT = 'Tin nhắn đã được thu hồi';

export const toMessageView = async (conv: ConvKeyInfo, message: ChatMessage): Promise<ChatMessageView> => {
  if (message.recalledAt) return { ...message, text: RECALLED_TEXT };
  if (message.keyVersion !== conv.keyVersion) return { ...message, text: null };
  const key = await getConversationKey(conv);
  if (!key) return { ...message, text: null };
  const text = await decryptText(key, message.nonce, message.ciphertext, {
    conversationId: message.conversationId,
    senderId: message.senderId,
    keyVersion: message.keyVersion,
  });
  return withRich(withCall(withFile(message, text)));
};

export const toConversationView = async (conv: ChatConversation): Promise<ChatConversationView> => ({
  ...conv,
  preview: conv.lastMessage ? previewText(await toMessageView(conv, conv.lastMessage)) : null,
});

export const encryptForSend = async (conv: ConvKeyInfo, senderId: string, text: string) => {
  const key = await getConversationKey(conv);
  if (!key) throw new Error('Không mở được khóa của cuộc trò chuyện này');
  const { nonce, ciphertext } = await encryptText(key, text, { conversationId: conv.id, senderId, keyVersion: conv.keyVersion });
  return { keyVersion: conv.keyVersion, nonce, ciphertext };
};

/** Giải mã một bản cũ của tin đã sửa; không giải được thì null (khóa cũ). AAD giống tin hiện tại */
export const decryptEdit = async (conv: ConvKeyInfo, message: ChatMessage, edit: ChatMessageEdit): Promise<string | null> => {
  if (edit.keyVersion !== conv.keyVersion) return null;
  const key = await getConversationKey(conv);
  if (!key) return null;
  const plain = await decryptText(key, edit.nonce, edit.ciphertext, { conversationId: message.conversationId, senderId: message.senderId, keyVersion: edit.keyVersion });
  return plain === null ? null : parseRich(plain).text;
};

/** Ngoài trang /chat: khôi phục khóa đã mở ở máy này (IndexedDB) nếu chưa có trong bộ nhớ, để giải mã được xem trước và tin */
export const restoreChatKey = async (userId: string): Promise<void> => {
  const keys = useChatKeysStore.getState();
  if (keys.privateKey || !userId) return;
  const saved = await loadUnlockedChatKey(userId);
  if (saved) keys.setUnlocked(saved.privateKey, saved.publicKey);
};

/** Ngoài trang /chat: danh sách cuộc trò chuyện đã giải mã, mới nhất trước; chưa mở khóa được thì xem trước trống */
export const loadConversations = async (userId: string): Promise<ChatConversationView[]> => {
  await restoreChatKey(userId);
  const list = await Promise.all((await getChatConversations()).map(toConversationView));
  return list.sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''));
};
