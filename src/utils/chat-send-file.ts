import { sendChatMessage, uploadChatAttachment } from '@/actions/chat';
import { attachmentCacheGeneration, cacheAttachment } from '@/utils/chat-blob-cache';
import { encryptFile } from '@/utils/chat-crypto';
import { encryptForSend } from '@/utils/chat-decrypt';
import { fileMessageText, isVideoMime, withFile } from '@/utils/chat-file';
import { videoMeta } from '@/utils/chat-video';
import type { ChatConversationView, ChatFileMeta, ChatMessageView, ChatReplyRef } from '@/types';
import type { OutboxUpload, UploadOptions } from '@/utils/chat-outbox';

interface Extra {
  reply?: ChatReplyRef;
  meta?: Pick<ChatFileMeta, 'duration' | 'peaks' | 'poster'>;
}

/** Mã hóa tệp ở máy bằng khóa riêng rồi tải bản mã lên; trả nội dung tin (tên, loại, khóa của tệp) để gửi sau */
export async function uploadFile(conversationId: number, file: File, options: UploadOptions, { reply, meta }: Extra = {}): Promise<OutboxUpload> {
  const startedAt = attachmentCacheGeneration();
  // Đọc thời lượng và ảnh bìa video chạy song song với tải lên
  const video = isVideoMime(file.type) ? videoMeta(file) : undefined;
  const { blob, key, iv } = await encryptFile(await file.arrayBuffer());
  options.signal.throwIfAborted();
  const { id } = await uploadChatAttachment(conversationId, blob, options);
  cacheAttachment(id, file, startedAt);
  const text = fileMessageText({ name: file.name.slice(0, 200), mime: file.type, size: file.size, key, iv, ...(await video), ...meta }, reply);
  return { attachmentId: id, text };
}

/** Tạo tin mang tệp đã tải lên */
export async function sendUploadedFile(conversation: ChatConversationView, meId: string, { attachmentId, text }: OutboxUpload): Promise<ChatMessageView> {
  const saved = await sendChatMessage(conversation.id, { ...(await encryptForSend(conversation, meId, text)), attachmentId });
  return withFile(saved, text);
}
