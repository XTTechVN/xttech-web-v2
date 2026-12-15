import type { ChatFileMeta, ChatMessage, ChatMessageView, ChatReplyRef } from '@/types';

/** Trần mỗi tệp gửi trong tin nhắn (khớp máy chủ: 200MB tính trên bản mã, thêm 16 byte thẻ GCM) */
export const CHAT_FILE_MAX_BYTES = 200 * 1024 * 1024 - 16;

const isFileMeta = (value: unknown): value is ChatFileMeta & { t: 'file' } => {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return v.t === 'file' && typeof v.name === 'string' && typeof v.mime === 'string' && typeof v.size === 'number' && typeof v.key === 'string' && typeof v.iv === 'string';
};

/** Nội dung tin (sẽ được mã hóa) cho một tin tệp */
export const fileMessageText = (meta: ChatFileMeta, reply?: ChatReplyRef): string => JSON.stringify({ t: 'file', ...meta, ...(reply ? { reply } : {}) });

/** Ghép nội dung đã giải mã thành tin hiển thị: tin có tệp thì tách thông tin tệp, `text` thành nhãn xem trước */
export const withFile = (message: ChatMessage, text: string | null): ChatMessageView => {
  if (text === null || !message.attachmentId) return { ...message, text };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isFileMeta(parsed)) return { ...message, text };
    const { name, mime, size, key, iv } = parsed;
    const { duration, reply, peaks, poster, width, height } = parsed as { duration?: unknown; reply?: unknown; peaks?: unknown; poster?: unknown; width?: unknown; height?: unknown };
    const sized = typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0 && width <= 20000 && height <= 20000;
    const wave = Array.isArray(peaks) && peaks.length > 0 && peaks.length <= 64 && peaks.every((p) => typeof p === 'number') ? (peaks as number[]) : undefined;
    const cover = typeof poster === 'string' && poster.startsWith(POSTER_PREFIX) && poster.length <= POSTER_MAX_CHARS ? poster : undefined;
    const file: ChatFileMeta = { name, mime, size, key, iv, ...(typeof duration === 'number' ? { duration } : {}), ...(wave ? { peaks: wave } : {}), ...(cover ? { poster: cover } : {}), ...(sized ? { width, height } : {}) };
    const label = isImageMime(mime) ? 'Đã gửi một ảnh' : isVideoMime(mime) ? 'Đã gửi một video' : isAudioMime(mime) ? 'Tin nhắn thoại' : `Tệp: ${name}`;
    const quoted = reply && typeof reply === 'object' && typeof (reply as ChatReplyRef).id === 'number' && typeof (reply as ChatReplyRef).text === 'string' ? (reply as ChatReplyRef) : null;
    return { ...message, text: label, file, reply: quoted };
  } catch {
    return { ...message, text };
  }
};

/** Ảnh bìa video nằm trong tin đã mã hóa (tối đa ~9KB chữ), nên giữ rất nhỏ */
export const POSTER_PREFIX = 'data:image/jpeg;base64,';
export const POSTER_MAX_CHARS = 6000;

export const isVideoMime = (mime: string) => /^video\/(mp4|webm|quicktime|ogg|x-m4v|3gpp)/.test(mime);

export type PreviewKind = 'word' | 'excel' | 'pdf';

/** Tệp có bộ xem trước ngay trong chat: Word (docx), Excel/CSV, PDF. Nhận theo đuôi tên tệp hoặc loại tệp */
export const previewKindOf = (name: string, mime: string): PreviewKind | null => {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'docx' || mime.includes('wordprocessingml')) return 'word';
  if (['xlsx', 'xls', 'csv'].includes(ext) || mime.includes('spreadsheetml') || mime === 'application/vnd.ms-excel' || mime === 'text/csv') return 'excel';
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  return null;
};

export const isAudioMime = (mime: string) => /^audio\//.test(mime);

export const isImageMime = (mime: string) => /^image\/(png|jpe?g|gif|webp|avif)$/.test(mime);

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
};

const FILE_ERRORS: Record<string, string> = {
  FILE_TOO_LARGE: 'Tệp quá lớn, tối đa 200MB.',
  QUOTA_EXCEEDED: 'Doanh nghiệp đã hết dung lượng lưu trữ.',
  CHAT_ATTACHMENT_INVALID: 'Tệp không hợp lệ, hãy chọn lại.',
};

export const fileErrorText = (code: string): string => FILE_ERRORS[code] ?? 'Gửi tệp lỗi, thử lại sau.';
