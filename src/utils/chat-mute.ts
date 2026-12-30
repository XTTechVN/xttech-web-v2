import type { ChatConversation, ChatMuteDuration } from '@/types';

export const MUTE_OPTIONS: { value: ChatMuteDuration; label: string }[] = [
  { value: '15m', label: 'Trong 15 phút' },
  { value: '30m', label: 'Trong 30 phút' },
  { value: '1h', label: 'Trong 1 giờ' },
  { value: '6h', label: 'Trong 6 giờ' },
  { value: '12h', label: 'Trong 12 giờ' },
  { value: 'forever', label: 'Cho đến khi được mở lại' },
];

/** Mã chọn "đang bật" trong ô chọn (không phải thời hạn nào) */
export const MUTE_OFF = 'off';

/** Thông báo đang tắt và còn hạn (máy chủ chỉ trả loại còn hạn lúc tải; trang mở lâu thì tự hết hạn ở đây) */
export const isMuted = (conv: Pick<ChatConversation, 'muteDuration' | 'mutedUntil'>, now = Date.now()): boolean =>
  !!conv.muteDuration && (!conv.mutedUntil || Date.parse(conv.mutedUntil) > now);

const pad = (n: number) => String(n).padStart(2, '0');

/** "Đến 17:30" (hôm nay) hoặc "Đến 17:30 18/12"; vĩnh viễn thì "Cho đến khi bạn bật lại" */
export const muteUntilText = (conv: Pick<ChatConversation, 'mutedUntil'>, now = new Date()): string => {
  if (!conv.mutedUntil) return 'Cho đến khi bạn bật lại';
  const t = new Date(conv.mutedUntil);
  const time = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
  return t.toDateString() === now.toDateString() ? `Đến ${time}` : `Đến ${time} ${pad(t.getDate())}/${pad(t.getMonth() + 1)}`;
};
