import { Bell } from 'lucide-react';
import type { AppNotification } from '@/types';
import { timeOfDay } from '@/utils/chat-format';
import { cn } from '@/utils/cn';
import { EVENT_STYLES, RECORD_CODE } from './notification-bell.constants';

interface Props {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}

const FALLBACK = { icon: Bell, tone: 'bg-slate-100 text-slate-500' };

// Tách theo mã bản ghi: phần ở vị trí lẻ là mã
const withCodes = (text: string) =>
  text.split(RECORD_CODE).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="whitespace-nowrap font-medium text-slate-700">
        {part}
      </span>
    ) : (
      part
    ),
  );

// Nằm dưới mốc ngày của danh sách nên chỉ cần hiện giờ
export function NotificationItem({ notification: n, onOpen }: Props) {
  const unread = !n.readAt;
  // Mã sự kiện máy chủ mới thêm mà app chưa biết: dùng biểu tượng chuông
  const { icon: Icon, tone } = EVENT_STYLES[n.eventCode] ?? FALLBACK;

  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className="group flex w-full cursor-pointer items-start gap-3 rounded-control px-2.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary active:bg-slate-100 md:hover:bg-slate-50"
    >
      <span aria-hidden className={cn('flex size-9 flex-none items-center justify-center rounded-full', tone, !unread && 'opacity-60')}>
        <Icon size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-sm leading-5 [overflow-wrap:anywhere]', unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-600')}>
          {n.title}
          {unread && <span className="sr-only"> (chưa đọc)</span>}
        </span>
        <span className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-slate-500 [overflow-wrap:anywhere]">{withCodes(n.body)}</span>
      </span>
      <span className="flex flex-none flex-col items-end gap-2">
        <span className={cn('text-xs leading-5 tabular-nums', unread ? 'font-medium text-primary' : 'text-slate-400')}>
          {timeOfDay(n.createdAt)}
        </span>
        <span aria-hidden className={cn('size-2 rounded-full', unread ? 'bg-primary' : 'bg-transparent')} />
      </span>
    </button>
  );
}
