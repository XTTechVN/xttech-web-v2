// Nơi duy nhất đổi thẻ APEX (dữ liệu thô từ máy chủ) sang phần đính kèm của tin nhắn
import { getAttendanceStatusLabel } from '@/types';
import type { AssistantAttendanceItem, AssistantCard, ChatItemRef, ChatItemRow, ChatRich } from '@/types';
import { attendanceTimeText, dmy, toComplaintItem, toCustomerItem, toDocumentItem, toLeaveItem } from '@/utils/chat-items';

/** Số dòng ghi thẳng trên thẻ, để bản ứng dụng cũ (chưa đọc `rows`) vẫn thấy */
const INLINE_ROWS = 3;

/** Khóa chống gửi hai lần: cùng một thẻ ở hai câu trả lời khác nhau vẫn gửi được */
export const cardSendKey = (replyMessageId: number, cardId: string): string => `${replyMessageId}:${cardId}`;

const rowOf = (a: AssistantAttendanceItem): ChatItemRow => ({
  label: [dmy(a.workDate), a.shiftName].filter(Boolean).join(' · '),
  detail: [
    attendanceTimeText(a.checkIn, a.checkOut),
    a.lateMinutes > 0 && `Muộn ${a.lateMinutes} phút`,
    a.earlyLeaveMinutes > 0 && `Về sớm ${a.earlyLeaveMinutes} phút`,
    a.totalHours > 0 && `${a.totalHours} giờ`,
  ]
    .filter(Boolean)
    .join(' · '),
  status: getAttendanceStatusLabel(a.status),
});

const periodText = (from: string, to: string): string => (from === to ? dmy(from) : `${dmy(from)} - ${dmy(to)}`);

const attendanceItem = (card: Extract<AssistantCard, { kind: 'attendance_list' }>): ChatItemRef => {
  const rows = card.items.map(rowOf);
  const rest = card.total - rows.length;
  const summary = rest > 0 ? `Tổng ${card.total} bản ghi, thẻ kèm ${rows.length} (còn ${rest})` : `Tổng ${card.total} bản ghi`;
  return {
    kind: 'attendance',
    id: `range:${card.fromDate}:${card.toDate}`,
    title: `Chấm công ${periodText(card.fromDate, card.toDate)}`,
    person: card.employeeName,
    detail: [summary, ...rows.slice(0, INLINE_ROWS).map((r) => `${r.label}: ${r.detail} · ${r.status}`)].join('\n'),
    status: '',
    rows,
  };
};

export function richOfCard(card: AssistantCard): ChatRich {
  switch (card.kind) {
    case 'project': {
      const { id, code, name, status } = card.project;
      return { project: { id, code, name, status } };
    }
    case 'attendance_list':
      return { item: attendanceItem(card) };
    case 'leave':
      return { item: toLeaveItem(card.leave) };
    case 'complaint':
      return { item: toComplaintItem(card.complaint) };
    case 'document':
      return { item: toDocumentItem(card.document) };
    case 'customer':
      return { item: toCustomerItem(card.customer) };
    // Máy chủ mới hơn giao diện: loại chưa biết thì không vẽ
    default:
      return {};
  }
}
