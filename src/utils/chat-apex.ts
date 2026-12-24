// Hàm thuần của tính năng gọi @APEX trong Tin nhắn: nhận diện tin gọi, gom ngữ cảnh, chọn tệp gửi kèm, dựng gói câu trả lời, tính quá hạn
import {
  APEX_CALL_STALE_MS,
  APEX_CONTEXT_LIMIT,
  APEX_FILES_MAX_BYTES,
  APEX_REPLY_MAX_BYTES,
  APEX_TEXT_MAX_CHARS,
  ASSISTANT_ATTACHMENT_MAX_DOC_BYTES,
  ASSISTANT_ATTACHMENT_MAX_IMAGE_BYTES,
  ASSISTANT_DOC_EXTENSIONS,
  ASSISTANT_IMAGE_EXTENSIONS,
  ASSISTANT_NAME,
} from '@/config/assistant';
import { CHAT_ITEM_KINDS } from '@/utils/chat-items';
import { itemLabel, richMessageText } from '@/utils/chat-rich';
import type {
  AssistantChatContextLine,
  AssistantChatFileSkip,
  ChatApexRich,
  ChatApexStatus,
  ChatApexView,
  ChatFileMeta,
  ChatItemRef,
  ChatMessageView,
} from '@/types';

/** Chữ chèn vào ô nhập khi chọn mục APEX trong gợi ý `@` */
export const APEX_TOKEN = `@${ASSISTANT_NAME}`;

/** Tô `@APEX` trong tin gọi như một tag (dùng chung cách hiển thị với người được nhắc) */
export const APEX_MENTION = { id: 'apex', name: ASSISTANT_NAME } as const;

/** Khóa react-query của thẻ xác nhận trong câu trả lời APEX: [khóa, id hội thoại trợ lý, id tin trả lời] */
export const APEX_DRAFTS_KEY = 'apex-drafts';

// `@APEX` đứng riêng (đầu tin hoặc sau khoảng trắng), không phân biệt hoa thường
const TOKEN_TEST = /(^|\s)@apex\b/i;
const TOKEN_ALL = /(^|\s)@apex\b/gi;

export const hasApexToken = (text: string): boolean => TOKEN_TEST.test(text);

/** Câu hỏi gửi cho trợ lý: bỏ `@APEX` (máy chủ cũng bỏ), gộp khoảng trắng thừa; rỗng thì máy chủ tự tóm tắt tin gần đây */
export const stripApexToken = (text: string): string =>
  text
    .replace(TOKEN_ALL, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, APEX_TEXT_MAX_CHARS);

const PLACEHOLDER_NAME_MAX = 120;

/** Tin thoại / âm thanh: không có nội dung đọc được và APEX không nghe, nên không đưa vào ngữ cảnh */
const isVoiceFile = (file: ChatFileMeta): boolean => file.duration !== undefined || file.mime.startsWith('audio/');

/** Dòng giữ chỗ của tin có tệp: `[tệp: tên]`, ảnh không tên thì `[ảnh]`. Chỉ để APEX biết nhóm có tệp nào, không mang nội dung tệp */
const filePlaceholder = (file: ChatFileMeta): string => {
  const name = file.name.replace(/[\s[\]]+/g, ' ').trim();
  if (name) return `[tệp: ${name.length > PLACEHOLDER_NAME_MAX ? name.slice(-PLACEHOLDER_NAME_MAX) : name}]`;
  return file.mime.startsWith('image/') ? '[ảnh]' : '[tệp]';
};

/** Thẻ đính kèm: chỉ báo loại, không gửi tiêu đề (tên khách, tài liệu, loại nghỉ) cho AI; chữ người dùng tự gõ thì giữ */
const itemPlaceholder = (message: ChatMessageView, item: ChatItemRef): string => {
  const tag = `[đính kèm: ${CHAT_ITEM_KINDS[item.kind].noun}]`;
  const typed = message.text && message.text !== itemLabel(item) ? message.text.trim() : '';
  return typed ? `${tag} ${typed}` : tag;
};

/**
 * Tin chữ đọc được và tin có tệp (dòng giữ chỗ) làm ngữ cảnh: bỏ tin thu hồi, không giải được, tin thoại, bản ghi cuộc gọi.
 * Hiện tin tệp không có chú thích riêng (`text` chỉ là nhãn xem trước) nên chỉ có dòng giữ chỗ, không có dạng "chữ kèm tệp".
 */
const contextLineOf = (message: ChatMessageView): AssistantChatContextLine | null => {
  if (message.recalledAt || message.text === null || message.call) return null;
  const { file } = message;
  if (!file && message.attachmentId) return null;
  if (file && isVoiceFile(file)) return null;
  // Tin tệp: `text` chỉ là nhãn xem trước (thường là tên tệp), nên chỉ gửi dòng giữ chỗ
  const text = file ? filePlaceholder(file) : message.item ? itemPlaceholder(message, message.item) : message.text.trim();
  const clipped = text.slice(0, APEX_TEXT_MAX_CHARS);
  return clipped ? { messageId: message.id, text: clipped } : null;
};

/**
 * Tối đa `APEX_CONTEXT_LIMIT` tin trước tin gọi, cũ trước mới sau, không trùng id. Câu trả lời APEX trước đó vẫn được giữ.
 * `replyId`: tin đang được trả lời, nếu là tin tệp thì bỏ khỏi ngữ cảnh vì tệp đã đi qua `files` (tránh trùng id)
 */
export const collectApexContext = (messages: ChatMessageView[], callMessageId: number, replyId?: number): AssistantChatContextLine[] => {
  const byId = new Map<number, AssistantChatContextLine>();
  for (const message of messages) {
    if (message.id >= callMessageId || byId.has(message.id)) continue;
    if (message.id === replyId && message.file) continue;
    const line = contextLineOf(message);
    if (line) byId.set(message.id, line);
  }
  return [...byId.values()].sort((a, b) => a.messageId - b.messageId).slice(-APEX_CONTEXT_LIMIT);
};

/** Trần byte của tệp gửi kèm theo đuôi tên tệp (cùng danh sách với cửa sổ trợ lý); đuôi lạ, kể cả tin thoại và video, thì null */
export const apexFileCap = (file: ChatFileMeta): number | null => {
  const dot = file.name.lastIndexOf('.');
  const ext = dot < 0 ? '' : file.name.slice(dot + 1).toLowerCase();
  if (ASSISTANT_IMAGE_EXTENSIONS.includes(ext)) return ASSISTANT_ATTACHMENT_MAX_IMAGE_BYTES;
  if (ASSISTANT_DOC_EXTENSIONS.includes(ext)) return ASSISTANT_ATTACHMENT_MAX_DOC_BYTES;
  return null;
};

/** Tệp của tin được trả lời, đã chọn để gửi kèm lượt gọi; `skipped` khác null thì chỉ báo lý do, không tải tệp */
export interface ApexFilePick {
  messageId: number;
  attachmentId: number;
  file: ChatFileMeta;
  /** Tên gửi cho máy chủ: bỏ khoảng trắng thừa, tối đa 255 ký tự (giữ phần cuối để còn đuôi) */
  name: string;
  skipped: AssistantChatFileSkip | null;
}

const FILE_NAME_MAX = 255;

/**
 * Chỉ đọc tệp của tin mà tin gọi đang trả lời (D16). Không có tin được trả lời, tin không kèm tệp hoặc đã thu hồi thì null.
 * Đuôi chưa hỗ trợ: `unsupported`; quá trần theo loại hoặc quá tổng `APEX_FILES_MAX_BYTES`: `too_large`.
 */
export const apexReplyFile = (replyTarget: ChatMessageView | null): ApexFilePick | null => {
  if (!replyTarget || replyTarget.recalledAt || !replyTarget.file || !replyTarget.attachmentId) return null;
  const { file } = replyTarget;
  const trimmed = file.name.trim();
  const name = (trimmed.length > FILE_NAME_MAX ? trimmed.slice(-FILE_NAME_MAX) : trimmed) || 'tep';
  const cap = apexFileCap(file);
  const skipped: AssistantChatFileSkip | null = cap === null ? 'unsupported' : file.size > Math.min(cap, APEX_FILES_MAX_BYTES) ? 'too_large' : null;
  return { messageId: replyTarget.id, attachmentId: replyTarget.attachmentId, file, name, skipped };
};

const utf8 = new TextEncoder();
const byteLength = (value: string) => utf8.encode(value).length;

/**
 * Gói câu trả lời (sẽ được mã hóa) `{"t":"msg","text":…,"apex":{…}}`. Cắt chữ sao cho CẢ GÓI JSON (gồm ký tự thoát)
 * không quá `APEX_REPLY_MAX_BYTES` byte UTF-8, thêm "…" khi cắt. Cắt theo ký tự Unicode để không tách đôi cặp surrogate.
 */
export const apexReplyText = (content: string, apex: ChatApexRich): string => {
  const build = (text: string) => richMessageText(text, { apex });
  const full = build(content);
  if (byteLength(full) <= APEX_REPLY_MAX_BYTES) return full;
  const chars = Array.from(content);
  const cut = (n: number) => build(`${chars.slice(0, n).join('').trimEnd()}…`);
  let low = 0;
  let high = chars.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (byteLength(cut(mid)) <= APEX_REPLY_MAX_BYTES) low = mid;
    else high = mid - 1;
  }
  return cut(low);
};

const OPEN_STATUSES: ReadonlySet<ChatApexStatus> = new Set(['running', 'ready']);

/** Số mili giây còn lại trước khi một lượt đang mở bị coi là quá hạn; lượt đã đóng thì null */
export const apexStaleInMs = (apex: ChatApexView, now = Date.now()): number | null =>
  OPEN_STATUSES.has(apex.status) ? Date.parse(apex.createdAt) + APEX_CALL_STALE_MS - now : null;

/** Lượt còn `running`/`ready` quá `createdAt + 120s`: tiến trình đã chết trước khi kịp báo `failed` */
export const isApexCallStale = (apex: ChatApexView, now = Date.now()): boolean => {
  const left = apexStaleInMs(apex, now);
  return left !== null && left <= 0;
};

/** Trạng thái để hiển thị: lượt quá hạn hiện là `failed` */
export const apexDisplayStatus = (apex: ChatApexView, now = Date.now()): ChatApexStatus => (isApexCallStale(apex, now) ? 'failed' : apex.status);
