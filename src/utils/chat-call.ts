import type { ChatCallMeta, ChatMessageView } from '@/types';

/** 32 ký tự hex: khớp mẫu callId của máy chủ */
export const newCallId = (): string => crypto.randomUUID().replace(/-/g, '');

export const formatDuration = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/** Nhãn ngắn của bản ghi cuộc gọi, dùng cho dòng trong khung chat và xem trước ở danh sách */
export const callLabel = ({ video, result, seconds }: ChatCallMeta): string => {
  const kind = video ? 'video' : 'thoại';
  if (result === 'missed') return `Cuộc gọi ${kind} nhỡ`;
  if (result === 'declined') return `Cuộc gọi ${kind} bị từ chối`;
  return `Cuộc gọi ${kind} · ${formatDuration(seconds)}`;
};

/** Nội dung tin (sẽ được mã hóa) ghi lại một cuộc gọi */
export const callMessageText = (meta: ChatCallMeta): string => JSON.stringify({ t: 'call', ...meta });

const isCallMeta = (value: unknown): value is ChatCallMeta & { t: 'call' } => {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return v.t === 'call' && typeof v.video === 'boolean' && typeof v.seconds === 'number' && (v.result === 'ended' || v.result === 'missed' || v.result === 'declined');
};

/** Tin giải mã được là bản ghi cuộc gọi thì tách ra, `text` thành nhãn ngắn */
export const withCall = (view: ChatMessageView): ChatMessageView => {
  if (view.text === null || view.file || !view.text.startsWith('{"t":"call"')) return view;
  try {
    const parsed: unknown = JSON.parse(view.text);
    if (!isCallMeta(parsed)) return view;
    const call: ChatCallMeta = { video: parsed.video, result: parsed.result, seconds: parsed.seconds };
    return { ...view, text: callLabel(call), call };
  } catch {
    return view;
  }
};

/** Câu báo khi không mở được micro/camera */
export const mediaErrorText = (error: unknown, video: boolean): string => {
  const name = error instanceof DOMException ? error.name : '';
  const device = video ? 'micro và camera' : 'micro';
  if (name === 'NotAllowedError' || name === 'SecurityError') return `Trình duyệt đang chặn ${device}. Hãy cho phép trong cài đặt trang rồi gọi lại.`;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return `Không tìm thấy ${device} trên máy này.`;
  if (name === 'NotReadableError') return `${device[0].toUpperCase()}${device.slice(1)} đang được ứng dụng khác dùng.`;
  return 'Không bắt đầu được cuộc gọi. Thử lại sau.';
};

/** Điện thoại, máy tính bảng không cho trang web lấy màn hình (Chrome Android có hàm nhưng gọi là lỗi) */
export const canShareScreen = () => {
  const ua = navigator.userAgent;
  const handheld = /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  return !handheld && !!navigator.mediaDevices?.getDisplayMedia;
};

/** Người dùng bấm Hủy ở hộp chọn màn hình: không phải lỗi */
export const isShareCancelled = (error: unknown) => error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError');
