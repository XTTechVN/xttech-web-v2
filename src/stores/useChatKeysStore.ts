// Khóa riêng đã mở của tin nhắn nội bộ (chỉ trong bộ nhớ; bản lưu lâu dài nằm ở IndexedDB, xem utils/chat-key-storage)
import { create } from 'zustand';
import { clearAttachmentCache } from '@/utils/chat-blob-cache';
import { clearUnlockedChatKey } from '@/utils/chat-key-storage';
import { unwrapConversationKey } from '@/utils/chat-crypto';

interface ChatKeysState {
  privateKey: CryptoKey | null;
  /** Khóa công khai ứng với khóa riêng đang mở, để phát hiện khi người dùng đã đặt lại mã chat ở máy khác */
  publicKey: string | null;
  setUnlocked: (privateKey: CryptoKey, publicKey: string) => void;
  lock: () => void;
}

// Khóa chung từng cuộc đã mở, theo "<id cuộc>:<phiên bản khóa>:<hộp khóa>"
const convKeyCache = new Map<string, Promise<CryptoKey>>();

const useChatKeysStore = create<ChatKeysState>()((set) => ({
  privateKey: null,
  publicKey: null,
  setUnlocked: (privateKey, publicKey) => {
    convKeyCache.clear();
    set({ privateKey, publicKey });
  },
  lock: () => {
    convKeyCache.clear();
    clearAttachmentCache();
    set({ privateKey: null, publicKey: null });
  },
}));

/** Khóa chung của cuộc trò chuyện; null nếu chưa mở khóa hoặc hộp khóa trống (đã đặt lại mã chat) */
export const getConversationKey = async (conv: { id: number; keyVersion: number; wrappedConvKey: string | null }): Promise<CryptoKey | null> => {
  const { privateKey } = useChatKeysStore.getState();
  if (!privateKey || !conv.wrappedConvKey) return null;
  const cacheKey = `${conv.id}:${conv.keyVersion}:${conv.wrappedConvKey.slice(0, 24)}`;
  let pending = convKeyCache.get(cacheKey);
  if (!pending) {
    pending = unwrapConversationKey(conv.wrappedConvKey, privateKey);
    convKeyCache.set(cacheKey, pending);
  }
  try {
    return await pending;
  } catch {
    convKeyCache.delete(cacheKey);
    return null;
  }
};

/** Đăng xuất: bỏ khóa trong bộ nhớ và bản lưu trên máy */
export const wipeChatKeys = async (): Promise<void> => {
  useChatKeysStore.getState().lock();
  await clearUnlockedChatKey();
};

export { useChatKeysStore };
