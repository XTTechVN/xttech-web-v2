import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import type { ChatMessageView } from '@/types';
import { timeOfDay } from '@/utils/chat-format';
import { MessageFile } from './message-file';
import { MessageMenu, type MessageMenuItem } from './message-menu';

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
  /** Tùy chọn của người gửi (Sửa, Thu hồi): có thì hiện nút ⋮ cạnh tin của mình */
  actions?: MessageMenuItem[];
  /** Có thì dòng "Đã chỉnh sửa" bấm được để xem lịch sử sửa */
  onShowHistory?: () => void;
}

export function MessageBubble({ message, mine, joined, senderName, senderTag, avatar, showAvatar, loadAttachment, actions, onShowHistory }: Props) {
  const recalled = !!message.recalledAt;
  const unreadable = message.text === null;
  // Ảnh và tệp đứng riêng, không khung bong bóng
  const bare = !recalled && !!message.file && !!message.attachmentId && !!loadAttachment;
  return (
    <div className={cn('group relative flex items-end gap-2', mine ? 'justify-end' : 'justify-start', joined ? 'mt-0.5' : 'mt-2')}>
      {mine && !recalled && actions && actions.length > 0 && <MessageMenu items={actions} />}
      {!mine && avatar && <div className="w-8 flex-none">{showAvatar && <Avatar src={avatar.src} name={avatar.name} size="sm" />}</div>}
      <div
        title={timeOfDay(message.createdAt)}
        className={cn(
          'max-w-[85%] md:max-w-[70%]', !mine && avatar && 'max-w-[calc(85%-2.5rem)] md:max-w-[70%]',
          bare
            ? cn('flex flex-col text-slate-900', mine ? 'items-end' : 'items-start')
            : cn('rounded-[18px] px-3.5 py-2', recalled ? 'border border-slate-200 bg-white text-slate-500' : mine ? 'bg-primary text-white' : 'bg-slate-100 text-slate-900'),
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
          <p className={cn('whitespace-pre-wrap text-sm [overflow-wrap:anywhere]', (unreadable || recalled) && 'italic', unreadable && 'opacity-70')}>
            {unreadable ? 'Không đọc được tin nhắn' : message.text}
          </p>
        )}
        {message.editedAt && !recalled && (
          <button
            type="button"
            onClick={onShowHistory}
            disabled={!onShowHistory}
            className={cn('mt-0.5 block text-xs underline-offset-2 enabled:hover:underline', bare ? 'text-slate-500' : mine ? 'text-white/80' : 'text-slate-500')}
          >
            Đã chỉnh sửa
          </button>
        )}
      </div>
    </div>
  );
}
