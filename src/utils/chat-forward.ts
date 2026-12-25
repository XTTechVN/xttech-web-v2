import { getChatAttachment, sendChatMessage, uploadChatAttachment } from '@/actions/chat';
import { openAttachment } from '@/components/chat/use-attachment-url';
import { encryptFile } from '@/utils/chat-crypto';
import { encryptForSend } from '@/utils/chat-decrypt';
import { fileMessageText, withFile } from '@/utils/chat-file';
import { itemLabel, projectLabel, richMessageText, withRich } from '@/utils/chat-rich';
import type { ChatConversationView, ChatMessageView } from '@/types';

/** Phần của một tin mà việc chuyển tiếp cần; thẻ APEX chưa gửi cũng dựng được dạng này */
export type ForwardableMessage = Pick<ChatMessageView, 'id' | 'text' | 'file' | 'attachmentId' | 'project' | 'item' | 'preview'>;

/** Tin có chuyển tiếp được không: chưa thu hồi, đọc được, không phải bản ghi cuộc gọi */
export const canForward = (message: ChatMessageView): boolean => !message.recalledAt && message.text !== null && !message.call;

/**
 * Chuyển tiếp một tin sang cuộc trò chuyện khác: giải mã ở máy rồi mã hóa lại bằng khóa của cuộc đích.
 * Tin chữ/dự án gửi lại nội dung (bỏ trích dẫn và tag của cuộc cũ). Tệp được tải về, mã hóa bằng khóa tệp mới rồi tải lên cuộc đích
 * (tệp đã gắn với tin cũ nên không dùng lại được).
 */
export async function forwardMessage(message: ForwardableMessage, target: ChatConversationView, meId: string): Promise<ChatMessageView> {
  if (message.file && message.attachmentId) {
    const blob = await openAttachment({ attachmentId: message.attachmentId, file: message.file, load: getChatAttachment });
    const { blob: cipher, key, iv } = await encryptFile(await blob.arrayBuffer());
    const uploaded = await uploadChatAttachment(target.id, cipher);
    const text = fileMessageText({ ...message.file, key, iv });
    const saved = await sendChatMessage(target.id, { ...(await encryptForSend(target, meId, text)), attachmentId: uploaded.id });
    return withFile(saved, text);
  }
  const project = message.project ?? undefined;
  const text = project && message.text === projectLabel(project) ? '' : (message.text ?? '');
  const item = message.item ?? undefined;
  const full = richMessageText(item && message.text === itemLabel(item) ? '' : text, { project, item, preview: message.preview });
  const saved = await sendChatMessage(target.id, await encryptForSend(target, meId, full));
  return withRich({ ...saved, text: full });
}
