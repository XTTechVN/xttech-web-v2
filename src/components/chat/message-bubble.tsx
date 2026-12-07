import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import type { ChatMessageView } from '@/types';
import { timeOfDay } from '@/utils/chat-format';
import { MessageFile } from './message-file';

interface Props {
  message: ChatMessageView;
  mine: boolean;
  /** Tin liền trước cùng người gửi trong vài phút: khoảng cách hẹp hơn */
  joined: boolean;
  /** Tên người gửi, chỉ truyền trong nhóm cho tin của người khác */
  senderName?: string;
  /** Nhãn cạnh tên người gửi, ví dụ "Khách" */
  senderTag?: string;
  /** Người gửi (tin của người khác): có thì chừa cột avatar bên trái; ảnh chỉ hiện ở tin cuối cụm */
  avatar?: { name: string; src?: string };
  showAvatar?: boolean;
  /** Tải bản mã tệp đính kèm; không truyền thì tin tệp chỉ hiện tên */
  loadAttachment?: (attachmentId: number) => Promise<ArrayBuffer>;
}

export function MessageBubble({ message, mine, joined, senderName, senderTag, avatar, showAvatar, loadAttachment }: Props) {
  const unreadable = message.text === null;
  // Ảnh và tệp đứng riêng, không khung bong bóng
  const bare = !!message.file && !!message.attachmentId && !!loadAttachment;
  return (
    <div className={cn('flex items-end gap-2', mine ? 'justify-end' : 'justify-start', joined ? 'mt-0.5' : 'mt-3')}>
      {!mine && avatar && <div className="w-8 flex-none">{showAvatar && <Avatar src={avatar.src} name={avatar.name} size="sm" />}</div>}
      <div
        className={cn(
          'max-w-[85%] md:max-w-[70%]', !mine && avatar && 'max-w-[calc(85%-2.5rem)] md:max-w-[70%]',
          bare
            ? cn('flex flex-col text-slate-900', mine ? 'items-end' : 'items-start')
            : cn('rounded-block px-3 py-2', mine ? 'bg-primary text-white' : 'border border-slate-200/80 bg-white text-slate-900'),
        )}
      >
        {senderName && !joined && (
          <p className="mb-0.5 flex items-center gap-1 text-xs font-medium text-primary">
            <span className="truncate">{senderName}</span>
            {senderTag && <span className="flex-none rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-medium text-amber-800">{senderTag}</span>}
          </p>
        )}
        {bare && message.file && message.attachmentId && loadAttachment ? (
          <MessageFile attachmentId={message.attachmentId} file={message.file} mine={mine} load={loadAttachment} />
        ) : (
          <p className={cn('whitespace-pre-wrap text-sm [overflow-wrap:anywhere]', unreadable && 'italic opacity-70')}>
            {unreadable ? 'Không đọc được tin nhắn' : message.text}
          </p>
        )}
        <p className={cn('mt-0.5 text-right text-xs tabular-nums', mine && !bare ? 'text-white/80' : 'text-slate-500')}>{timeOfDay(message.createdAt)}</p>
      </div>
    </div>
  );
}
