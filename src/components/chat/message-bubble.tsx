import { Eye } from 'lucide-react';
import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import type { ChatMessageView } from '@/types';
import { timeOfDay } from '@/utils/chat-format';
import { isAudioMime } from '@/utils/chat-file';
import { MentionText, ProjectCard, ReplyQuote } from './message-extras';
import { MessageFile } from './message-file';
import { MessageMenu, type MessageMenuItem } from './message-menu';
import { ReactionBadges } from './message-reactions';
import { VoicePlayer } from './voice-player';

// Mỗi người gửi một màu tên cố định (theo mã người dùng) để đọc nhóm đông người cho dễ
const NAME_COLORS = [
  'text-teal-700',
  'text-blue-700',
  'text-violet-700',
  'text-rose-700',
  'text-amber-700',
  'text-emerald-700',
  'text-orange-700',
  'text-indigo-700',
];
const nameColor = (senderId: string) => NAME_COLORS[[...senderId].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % NAME_COLORS.length];

interface Props {
  message: ChatMessageView;
  mine: boolean;
  /** Id người đang xem: tag của mình được tô nổi */
  meId?: string;
  /** Tin liền trước cùng người gửi trong vài phút: khoảng cách hẹp hơn, góc bo nối liền */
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
  /** Tùy chọn trên tin (Trả lời, Sửa, Thu hồi): có thì hiện nút ⋮ cạnh tin */
  actions?: MessageMenuItem[];
  /** Có thì nhãn "Đã sửa" bấm được để xem lịch sử sửa */
  onShowHistory?: () => void;
  /** Bấm khối trích dẫn thì cuộn tới tin gốc */
  onJumpTo?: (messageId: number) => void;
  /** Người xem có quyền mở dự án đính kèm */
  canOpenProject?: boolean;
  /** Số người đã xem tin của mình (nhóm): hiện biểu tượng mắt ở góc bong bóng */
  seenBy?: number;
  /** Thả/gỡ cảm xúc (chọn lại đúng cảm xúc đang có là gỡ); không truyền thì chỉ xem */
  onReact?: (emoji: string) => void;
}

export function MessageBubble({
  message,
  mine,
  meId = '',
  joined,
  senderName,
  senderTag,
  avatar,
  showAvatar,
  loadAttachment,
  actions,
  onShowHistory,
  onJumpTo,
  canOpenProject = false,
  seenBy = 0,
  onReact,
}: Props) {
  const recalled = !!message.recalledAt;
  const unreadable = message.text === null;
  const voice = !!message.file && isAudioMime(message.file.mime);
  // Ảnh, tệp và thẻ dự án đứng riêng, không khung bong bóng (tin thoại thì có khung)
  const bare = !recalled && ((!!message.file && !voice && !!message.attachmentId && !!loadAttachment) || !!message.project);
  const mentionsMe = !mine && !!meId && !!message.mentions?.some((m) => m.id === meId);
  const showText = !message.project || message.text !== `Dự án ${message.project.code}`;
  const edited = !!message.editedAt && !recalled;
  const myReaction = message.reactions?.find((r) => r.userId === meId)?.emoji;
  const menu = !recalled && actions && actions.length > 0 ? <MessageMenu items={actions} onReact={onReact} myReaction={myReaction} /> : null;

  const bubbleCls = cn(
    'relative rounded-[18px] px-3.5 py-2',
    mine ? 'rounded-br-[6px] bg-primary text-white' : 'rounded-bl-[6px] bg-slate-100 text-slate-900',
    joined && (mine ? 'rounded-tr-[6px]' : 'rounded-tl-[6px]'),
    mentionsMe && 'bg-amber-50 ring-1 ring-amber-300',
  );

  // Giờ, số người đã xem và nhãn "Đã sửa" nằm ở góc dưới phải; chữ chừa chỗ bằng một khoảng trống cuối dòng
  const footer = (
    <span
      className={cn(
        'absolute bottom-1.5 right-3 flex items-center gap-1.5 text-[11px] leading-none tabular-nums',
        mine ? 'text-white/75' : 'text-slate-500',
      )}
    >
      {edited && (
        <button
          type="button"
          onClick={onShowHistory}
          disabled={!onShowHistory}
          aria-label="Đã chỉnh sửa, xem lịch sử"
          className="underline-offset-2 enabled:hover:underline"
        >
          Đã sửa
        </button>
      )}
      {seenBy > 0 && (
        <span className="inline-flex items-center gap-0.5" aria-label={`${seenBy} người đã xem`}>
          <Eye size={12} aria-hidden /> {seenBy}
        </span>
      )}
      <time dateTime={message.createdAt}>{timeOfDay(message.createdAt)}</time>
    </span>
  );
  // 3rem cho giờ; mỗi mục thêm (Đã sửa, mắt + số) cộng thêm chỗ
  const spacer = <span aria-hidden className="inline-block" style={{ width: `${3 + (edited ? 3.25 : 0) + (seenBy > 0 ? 2.25 : 0)}rem` }} />;

  const textBlock = (
    <p className="whitespace-pre-wrap text-sm leading-[1.35] [overflow-wrap:anywhere]">
      <MentionText text={message.text ?? ''} mentions={message.mentions} meId={meId} mine={mine} />
      {spacer}
    </p>
  );

  return (
    <div
      data-message-id={message.id}
      className={cn('group relative flex items-end gap-2', mine ? 'justify-end' : 'justify-start', joined ? 'mt-[3px]' : 'mt-3')}
    >
      {mine && menu}
      {!mine && avatar && (
        <div className="w-8 flex-none">
          {showAvatar && <Avatar src={avatar.src} name={avatar.name} size="sm" shape="square" className="!rounded-[10px]" />}
        </div>
      )}
      <div
        className={cn(
          'flex max-w-[85%] flex-col md:max-w-[70%]',
          mine ? 'items-end' : 'items-start',
          !mine && avatar && 'max-w-[calc(85%-2.5rem)] md:max-w-[70%]',
        )}
      >
        {senderName && !joined && (
          <p className="mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold leading-tight">
            <span className={cn('truncate', nameColor(message.senderId))}>{senderName}</span>
            {senderTag && (
              <span className="flex-none rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-medium text-amber-800">{senderTag}</span>
            )}
          </p>
        )}
        {recalled ? (
          <p className="rounded-[18px] border border-slate-200 bg-white px-3.5 py-2 text-sm italic text-slate-500">{message.text}</p>
        ) : bare ? (
          <>
            {message.reply && <ReplyQuote reply={message.reply} mine={mine} onJump={onJumpTo ? () => onJumpTo(message.reply!.id) : undefined} />}
            {message.project && <ProjectCard project={message.project} canOpen={canOpenProject} />}
            {message.file && message.attachmentId && loadAttachment && (
              <MessageFile attachmentId={message.attachmentId} file={message.file} mine={mine} load={loadAttachment} />
            )}
            {message.project && showText && (
              <div className={cn(bubbleCls, 'mt-1')}>
                {textBlock}
                {footer}
              </div>
            )}
            {edited && !message.project && (
              <button
                type="button"
                onClick={onShowHistory}
                disabled={!onShowHistory}
                className="mt-0.5 block text-xs text-slate-500 underline-offset-2 enabled:hover:underline"
              >
                Đã chỉnh sửa
              </button>
            )}
          </>
        ) : (
          <>
            {message.reply && <ReplyQuote reply={message.reply} mine={mine} onJump={onJumpTo ? () => onJumpTo(message.reply!.id) : undefined} />}
            <div className={bubbleCls}>
              {voice && message.file && message.attachmentId && loadAttachment ? (
                <VoicePlayer attachmentId={message.attachmentId} file={message.file} mine={mine} load={loadAttachment} />
              ) : unreadable ? (
                <p className="text-sm italic opacity-70">
                  Không đọc được tin nhắn
                  {spacer}
                </p>
              ) : (
                textBlock
              )}
              {footer}
            </div>
          </>
        )}
        {!recalled && message.reactions && <ReactionBadges reactions={message.reactions} meId={meId} align={mine ? 'end' : 'start'} onToggle={onReact} />}
      </div>
      {!mine && menu}
    </div>
  );
}
