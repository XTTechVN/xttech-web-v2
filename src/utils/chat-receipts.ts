import type { ChatConversationView } from '@/types';

/** Dòng trạng thái dưới tin cuối của mình: Đã gửi / Đã nhận / Đã xem (nhóm: kèm số người, khi chưa ai xem). Phòng khách không có biên nhận */
export const receiptText = (conv: Pick<ChatConversationView, 'kind' | 'receipts'>, messageId: number): string | null => {
  if (conv.kind === 'guest') return null;
  const total = conv.receipts.length;
  if (total === 0) return 'Đã gửi';
  const read = conv.receipts.filter((r) => (r.readId ?? 0) >= messageId).length;
  const delivered = conv.receipts.filter((r) => (r.deliveredId ?? 0) >= messageId).length;
  const group = conv.kind === 'group';
  if (read === total) return 'Đã xem';
  if (read > 0) return `Đã xem ${read}/${total}`;
  if (delivered === total) return 'Đã nhận';
  if (delivered > 0 && group) return `Đã nhận ${delivered}/${total}`;
  return 'Đã gửi';
};
