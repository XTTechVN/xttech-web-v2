import { createMyChatKeys, resetMyChatKeys } from '@/actions/chat';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { createKeyBundle, unlockPrivateKey } from '@/utils/chat-crypto';
import { saveUnlockedChatKey } from '@/utils/chat-key-storage';
import type { ChatKeys } from '@/types';

export const CODE_LENGTH = 6;
export const isValidCode = (code: string): boolean => new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);

/** Mở khóa bằng mã chat: sai mã thì ném lỗi. Đúng thì lưu khóa trên máy này và đưa vào bộ nhớ */
export const unlockChat = async (userId: string, keys: ChatKeys, code: string): Promise<void> => {
  const privateKey = await unlockPrivateKey(keys, code);
  await saveUnlockedChatKey(userId, keys.publicKey, privateKey);
  useChatKeysStore.getState().setUnlocked(privateKey, keys.publicKey);
};

/** Đặt mã chat mới (lần đầu hoặc đặt lại). Đặt lại tạo khóa mới nên mọi tin cũ không đọc được nữa */
export const setupChat = async (userId: string, code: string, reset: boolean): Promise<ChatKeys> => {
  const bundle = await createKeyBundle(code);
  if (reset) await resetMyChatKeys(bundle);
  else await createMyChatKeys(bundle);
  const privateKey = await unlockPrivateKey(bundle, code);
  await saveUnlockedChatKey(userId, bundle.publicKey, privateKey);
  useChatKeysStore.getState().setUnlocked(privateKey, bundle.publicKey);
  return bundle;
};
