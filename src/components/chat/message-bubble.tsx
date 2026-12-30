import { memo, useState, useRef } from 'react';
import { Copy, Download, Reply } from 'lucide-react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Avatar } from '@/components';
import { ApexMark } from '@/components/assistant/apex-mark';
import { cn } from '@/utils/cn';
import { APEX_MENTION } from '@/utils/chat-apex';
import type { ChatItemKind, ChatMessageView } from '@/types';
import { ApexCallNotice } from './apex-call-notice';
import { ApexReplyBubble } from './apex-reply-bubble';
import type { ApexBubbleContext } from './use-apex';
import { timeOfDay } from '@/utils/chat-format';
import { isAudioMime, isImageMime } from '@/utils/chat-file';
import { canCopyImage, copyImage } from '@/utils/chat-clipboard';
import { itemLabel } from '@/utils/chat-rich';
import { ItemCard, ProjectCard } from './item-card';
import { LinkPreviewCard } from './link-preview';
import { MentionText, ReplyQuote } from './message-extras';
import { MessageFile } from './message-file';
import { downloadAttachment, openAttachment, type AttachmentRef } from './use-attachment-url';
import { MessageActionSheet } from './message-action-sheet';
import { MessageMenu, type MessageMenuHandle, type MessageMenuItem } from './message-menu';
import { useLongPress } from './use-long-press';
import { useSwipeReply } from './use-swipe-reply';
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

/** Thêm "Tải về" (ảnh thì thêm "Sao chép ảnh") ngay sau "Trả lời" (trước Sửa, Thu hồi); không có tệp thì giữ nguyên danh sách */
const withFileActions = (actions: MessageMenuItem[], attachment: AttachmentRef | null): MessageMenuItem[] => {
  if (!attachment) return actions;
  const item: MessageMenuItem = {
    label: 'Tải về',
    icon: <Download size={16} />,
    onClick: () => void downloadAttachment(attachment).catch(() => toast.error('Không tải được tệp, thử lại sau')),
  };
  const copy: MessageMenuItem[] =
    isImageMime(attachment.file.mime) && canCopyImage()
      ? [{ label: 'Sao chép ảnh', icon: <Copy size={16} />, onClick: () => void copyImage(() => openAttachment(attachment)) }]
      : [];
  const at = actions.findIndex((a) => a.label === 'Trả lời') + 1;
  return [...actions.slice(0, at), ...copy, item, ...actions.slice(at)];
};

interface Props {
  message: ChatMessageView;
  mine: boolean;
  /** Id người đang xem: để biết cảm xúc nào là của mình */
  meId?: string;
  /** Tin liền trước cùng người gửi trong vài phút: khoảng cách hẹp hơn, không lặp tên */
  joined: boolean;
  /** Tên người gửi, chỉ truyền trong nhóm cho tin của người khác */
  senderName?: string;
  /** Nhãn cạnh tên người gửi, ví dụ "Khách" */
  senderTag?: string;
  /** Người gửi (tin của người khác): có thì chừa cột avatar bên trái; ảnh chỉ hiện ở tin cuối cụm */
  avatar?: { name: string; src?: string };
  showAvatar?: boolean;
  /** Avatar tròn hoàn toàn (cửa sổ chat nhỏ); mặc định bo vuông kiểu Zalo */
  roundAvatar?: boolean;
  /** Hiện giờ gửi dưới tin (chỉ truyền cho tin cuối khung chat); các tin khác không hiện giờ */
  showTime?: boolean;
  /** Ghi chú cạnh giờ ở tin cuối của mình, ví dụ "Đã xem" */
  timeNote?: string | null;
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
  /** Loại bản ghi đính kèm mà người xem được mở (theo quyền) */
  canOpenItem?: (kind: ChatItemKind) => boolean;
  /** Thả/gỡ cảm xúc (chọn lại đúng cảm xúc đang có là gỡ); không truyền thì chỉ xem */
  onReact?: (emoji: string) => void;
  /** Có thì hiện tin gọi / câu trả lời APEX (máy chủ đã xác nhận liên kết); phòng khách không truyền */
  apex?: ApexBubbleContext;
  /** Tin vừa đến sau khi mở cuộc trò chuyện: nảy ra khi hiện */
  animateIn?: boolean;
}

function MessageBubbleView({
  message,
  mine: mineProp,
  meId = '',
  joined: joinedProp,
  senderName,
  senderTag,
  animateIn = false,
  avatar,
  showAvatar,
  roundAvatar,
  showTime,
  timeNote,
  loadAttachment,
  actions,
  onShowHistory,
  onJumpTo,
  canOpenProject = false,
  canOpenItem,
  onReact,
  apex,
}: Props) {
  const reduceMotion = useReducedMotion();
  const link = apex ? message.apex : null;
  // Câu trả lời APEX nằm bên trái với mọi người (kể cả người gọi), không nối với tin liền trước
  const apexReply = link?.role === 'reply';
  const mine = mineProp && !apexReply;
  const joined = joinedProp && !apexReply;
  const recalled = !!message.recalledAt;
  const unreadable = message.text === null;
  const voice = !!message.file && isAudioMime(message.file.mime);
  // Ảnh, tệp và thẻ dự án đứng riêng, không khung bong bóng (tin thoại thì có khung)
  const bare = !recalled && ((!!message.file && !voice && !!message.attachmentId && !!loadAttachment) || !!message.project || !!message.item);
  const showText = message.project ? message.text !== `Dự án ${message.project.code}` : message.item ? message.text !== itemLabel(message.item) : true;
  const attached = !!message.project || !!message.item;
  const edited = !!message.editedAt && !recalled;
  const myReaction = message.reactions?.find((r) => r.userId === meId)?.emoji;
  // "Tải về" (và "Sao chép ảnh") cho mọi tin có tệp (ảnh, video, tin thoại, tệp), của mình hay của người khác; chỉ cần quyền đọc nên không phụ thuộc `actions`
  const items = withFileActions(actions ?? [], !recalled && message.file && message.attachmentId && loadAttachment ? { attachmentId: message.attachmentId, file: message.file, load: loadAttachment } : null);
  const hasMenu = !recalled && items.length > 0;
  const menuRef = useRef<MessageMenuHandle>(null);
  // Đang bôi đen chữ trong tin thì giữ menu của trình duyệt để sao chép đúng đoạn đó.
  // Ghi nhận lúc nhấn chuột vì macOS tự bôi đen một từ khi chuột phải.
  const hadSelection = useRef(false);
  const menu = hasMenu ? <MessageMenu ref={menuRef} items={items} onReact={onReact} myReaction={myReaction} mine={mine} /> : null;
  const [sheetOpen, setSheetOpen] = useState(false);
  const press = useLongPress(() => setSheetOpen(true), hasMenu);
  const replyAction = hasMenu ? items.find((item) => item.label === 'Trả lời') : undefined;
  const swipe = useSwipeReply(() => replyAction?.onClick(), !!replyAction);
  // Một phần tử chỉ nhận một bộ xử lý chạm: ghép bấm giữ với vuốt trả lời
  const touch = {
    ...press,
    onTouchStart: (e: React.TouchEvent) => {
      press.onTouchStart(e);
      swipe.handlers.onTouchStart(e);
    },
    onTouchMove: (e: React.TouchEvent) => {
      press.onTouchMove(e);
      swipe.handlers.onTouchMove(e);
    },
    onTouchEnd: () => {
      press.onTouchEnd();
      swipe.handlers.onTouchEnd();
    },
    onTouchCancel: () => {
      press.onTouchCancel();
      swipe.handlers.onTouchCancel();
    },
    onMouseDown: (e: React.MouseEvent) => {
      const selection = window.getSelection();
      hadSelection.current = !!selection && !selection.isCollapsed && e.currentTarget.contains(selection.anchorNode);
    },
    onContextMenu: (e: React.MouseEvent) => {
      press.onContextMenu(e);
      // Điện thoại đã dùng bấm giữ (defaultPrevented)
      if (e.defaultPrevented || !hasMenu || hadSelection.current) return;
      e.preventDefault();
      menuRef.current?.openAt(e.clientX, e.clientY);
    },
  };

  const bubbleCls = cn(
    'relative rounded-control px-3.5 py-2',
    mine ? 'border border-primary/30 bg-[color-mix(in_srgb,var(--color-primary)_14%,white)] text-slate-900' : 'bg-slate-200 text-slate-900',
  );

  // Nhãn "Đã sửa" và giờ gửi (tin cuối) nằm ở góc dưới phải bong bóng; chữ chừa chỗ bằng một khoảng trống cuối dòng
  // Tin cuối có bong bóng chữ thì giờ gửi nằm trong bong bóng; tin dạng thẻ/tệp/thu hồi thì giờ nằm dưới như cũ
  const timeInside = !!showTime && !recalled && !(link && apexReply && apex) && (!bare || (attached && showText));
  const hasFooter = edited || timeInside;
  const footer = !hasFooter ? null : (
    <span
      className={cn(
        'flex items-center gap-1.5 text-[11px] leading-none tabular-nums',
        // Có giờ: một dòng riêng dưới chữ, căn phải; chỉ "Đã sửa": góc dưới phải, chữ chừa chỗ
        timeInside ? (mine ? 'mt-1 justify-end' : 'mt-1 justify-start') : 'absolute bottom-1.5 right-3',
        'text-slate-600',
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
      {timeInside && <time dateTime={message.createdAt}>{timeOfDay(message.createdAt)}</time>}
    </span>
  );
  // Mỗi mục (Đã sửa, giờ) cần thêm chỗ
  const spacer = !hasFooter || timeInside ? null : <span aria-hidden className="inline-block" style={{ width: `${(edited ? 3.25 : 0)}rem` }} />;

  const textBlock = (
    <p className="whitespace-pre-wrap text-sm leading-[1.35] [overflow-wrap:anywhere]">
      <MentionText text={message.text ?? ''} mentions={link?.role === 'call' ? [...(message.mentions ?? []), APEX_MENTION] : message.mentions} />
      {spacer}
    </p>
  );

  // Có thẻ xem trước: chữ (nửa trên) và thẻ (nửa dưới) dính liền thành một khối cùng bề rộng
  const withPreview = (content: React.ReactNode, className?: string) =>
    message.preview ? (
      <div data-bubble className={cn('flex w-72 max-w-full flex-col rounded-control', className)}>
        <div className={cn(bubbleCls, 'rounded-b-none')}>{content}</div>
        <LinkPreviewCard preview={message.preview} className={mine ? 'border-primary/30' : undefined} />
      </div>
    ) : (
      <div data-bubble className={cn(bubbleCls, className)}>{content}</div>
    );

  const row = (
    <motion.div
      data-message-id={message.id}
      // Chỉ dùng opacity + dịch lên (chạy trên GPU, không làm chữ bị nhòe như khi scale)
      initial={animateIn && !reduceMotion ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn('group relative flex items-end gap-2 max-md:overflow-x-clip', mine ? 'justify-end' : 'justify-start', joined ? 'mt-[3px]' : 'mt-3')}
    >
      {mine && menu}
      {replyAction && swipe.offset !== 0 && (
        <span
          aria-hidden
          style={{ opacity: swipe.progress }}
          className={cn('absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-600 md:hidden', swipe.offset > 0 ? 'left-1' : 'right-1')}
        >
          <Reply size={16} />
        </span>
      )}
      {!mine && avatar && (
        <div className="w-8 flex-none">
          {apexReply ? (
            <span className="flex justify-center">
              <ApexMark size="sm" />
            </span>
          ) : (
            showAvatar && <Avatar src={avatar.src} name={avatar.name} size="sm" shape={roundAvatar ? undefined : 'square'} className={roundAvatar ? undefined : '!rounded-[10px]'} />
          )}
        </div>
      )}
      <motion.div
        // Kéo theo tay 1:1; thả ra thì bật về chỗ cũ bằng lò xo
        animate={{ x: swipe.offset }}
        transition={swipe.dragging ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
        className={cn(
          'flex max-w-[85%] flex-col md:max-w-[70%]',
          mine ? 'items-end' : 'items-start',
          !mine && avatar && 'max-w-[calc(85%-2.5rem)] md:max-w-[70%]',
          // Tin có thẻ đính kèm được rộng hơn tin chữ, để thẻ không bị bóp ở cột chat hẹp
          (attached || (apexReply && !!message.apexRich?.cardCount)) && 'max-w-[calc(100%-2.5rem)] md:max-w-[calc(100%-2.5rem)]',
          hasMenu && 'max-md:select-none max-md:[-webkit-touch-callout:none]',
          replyAction && 'max-md:touch-pan-y',
        )}
        {...touch}
      >
        {senderName && !joined && !apexReply && (
          <p className="mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold leading-tight">
            <span className={cn('truncate', nameColor(message.senderId))}>{senderName}</span>
            {senderTag && (
              <span className="flex-none rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-medium text-amber-800">{senderTag}</span>
            )}
          </p>
        )}
        {link && apexReply && apex ? (
          <div data-bubble className="max-w-full rounded-control">
            <ApexReplyBubble message={message} link={link} context={apex} />
          </div>
        ) : recalled ? (
          <p className="rounded-control border border-slate-200 bg-white px-3.5 py-2 text-sm italic text-slate-500">{message.text}</p>
        ) : bare ? (
          <>
            {message.reply && <ReplyQuote reply={message.reply} mine={mine} onJump={onJumpTo ? () => onJumpTo(message.reply!.id) : undefined} />}
            <div data-bubble className={cn('flex max-w-full flex-col rounded-block', mine ? 'items-end' : 'items-start')}>
              {message.project && <ProjectCard project={message.project} canOpen={canOpenProject} />}
              {message.item && <ItemCard item={message.item} canOpen={!!canOpenItem?.(message.item.kind)} />}
              {message.file && message.attachmentId && loadAttachment && (
                <MessageFile attachmentId={message.attachmentId} file={message.file} mine={mine} load={loadAttachment} />
              )}
            </div>
            {attached &&
              showText &&
              withPreview(
                <>
                  {textBlock}
                  {footer}
                </>,
                'mt-1',
              )}
            {edited && !attached && (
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
            {message.reply && <ReplyQuote reply={message.reply} mine={mine} tucked onJump={onJumpTo ? () => onJumpTo(message.reply!.id) : undefined} />}
            {withPreview(
              <>
              {voice && message.file && message.attachmentId && loadAttachment ? (
                <VoicePlayer attachmentId={message.attachmentId} file={message.file} load={loadAttachment} />
              ) : unreadable ? (
                <p className="text-sm italic opacity-70">
                  Không đọc được tin nhắn
                  {spacer}
                </p>
              ) : (
                textBlock
              )}
              {footer}
              </>,
            )}
          </>
        )}
        {!recalled && message.reactions && <ReactionBadges reactions={message.reactions} meId={meId} align={mine ? 'end' : 'start'} onToggle={onReact} />}
      </motion.div>
      {!mine && menu}
      <AnimatePresence>{sheetOpen && hasMenu && <MessageActionSheet items={items} onReact={onReact} myReaction={myReaction} onClose={() => setSheetOpen(false)} />}</AnimatePresence>
    </motion.div>
  );
  // Giờ gửi nằm ngoài hàng chứa avatar để avatar ngang đáy bong bóng, không bị đẩy xuống theo dòng giờ
  const timeLine = showTime && (!timeInside || !!timeNote) && (
    <motion.p
      initial={animateIn && !reduceMotion ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
      className={cn('mt-0.5 px-1 text-[11px] tabular-nums text-slate-600', mine ? 'text-right' : avatar && 'pl-[44px]')}
    >
      {!timeInside && <time dateTime={message.createdAt}>{timeOfDay(message.createdAt)}</time>}
      {timeNote && (timeInside ? timeNote : ` · ${timeNote}`)}
    </motion.p>
  );
  if (!apex || link?.role !== 'call') {
    return (
      <>
        {row}
        {timeLine}
      </>
    );
  }
  return (
    <>
      {row}
      {timeLine}
      <ApexCallNotice message={message} link={link} context={apex} />
    </>
  );
}

type MenuLike = readonly { label: string }[] | undefined;
const sameActions = (a: MenuLike, b: MenuLike) => a === b || (!!a && !!b && a.length === b.length && a.every((item, i) => item.label === b[i].label));

/**
 * Cha vẽ lại (gõ phím, cuộn, đồng hồ 30 giây) tạo hàm và mảng mới cho mọi tin dù nội dung không đổi. So theo dữ liệu thật
 * (tin, người gửi, cờ hiển thị, tên các tùy chọn) và chỉ so có/không với các hàm: hàm đóng gói chỉ chứa setter ổn định
 * và đúng tin này, nên bỏ qua vẫn gọi đúng. Nhờ vậy đổi một tin chỉ vẽ lại tin đó.
 */
const propsEqual = (prev: Props, next: Props) => {
  for (const key of Object.keys(next) as (keyof Props)[]) {
    if (key === 'actions') continue;
    const a = prev[key];
    const b = next[key];
    if (key === 'apex') {
      const x = a as Props['apex'];
      const y = b as Props['apex'];
      if (x === y) continue;
      if (!x || !y || x.meId !== y.meId || !x.onRecall !== !y.onRecall) return false;
      continue;
    }
    if (typeof a === 'function' || typeof b === 'function') {
      if (!a !== !b) return false;
      continue;
    }
    if (a !== b) return false;
  }
  return sameActions(prev.actions, next.actions);
};

export const MessageBubble = memo(MessageBubbleView, propsEqual);
