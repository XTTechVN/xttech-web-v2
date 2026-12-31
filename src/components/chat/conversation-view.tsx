'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, CircleCheck, Copy, CornerUpLeft, Forward, Info, MessageCircle, Pencil, Phone, Search, Undo2, Video } from 'lucide-react';
import {
  chatErrorCode,
  getChatAttachment,
  getChatMessages,
  markChatRead,
  reactChatMessage,
  recallChatMessage,
  getChatLinkPreview,
  sendChatMessage,
  updateChatMessage,
} from '@/actions/chat';
import { Image as AntdImage } from 'antd';
import { useShallow } from 'zustand/react/shallow';
import { useMeStore } from '@/stores';
import { Avatar } from '@/components';
import { AnimatePresence } from 'motion/react';
import { Button, IconAction, TabState } from '@/components-remake';
import { getProjects } from '@/actions/project';
import { sendChatTyping } from '@/actions/chat';
import { useCan, useDebounce } from '@/hooks';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import { copyText } from '@/utils/copy-text';
import { showSuccessToast } from '@/utils/error';
import { CHAT_ITEM_KINDS, CHAT_ITEM_ORDER, searchChatItems } from '@/utils/chat-items';
import { hrefOf, shrinkPreviewImage } from '@/utils/chat-link';
import { itemLabel, projectLabel, replyRefOf, richMessageText, withRich } from '@/utils/chat-rich';
import type { VoiceResult } from '@/components/chat/voice-recorder';
import { voicePeaks } from '@/utils/chat-voice';
import { fileErrorText } from '@/utils/chat-file';
import { sendUploadedFile, uploadFile } from '@/utils/chat-send-file';
import type { OutboxInput } from '@/utils/chat-outbox';
import { confirmQueuedMessage, queueChatMessages, useChatOutboxStore } from '@/stores/useChatOutboxStore';
import { useKeepScrollOnResize } from './use-keep-scroll-on-resize';
import { MessageConfirm } from './message-confirm';
import type { ChatConversationView, ChatItemKind, ChatMention, ChatLinkPreview, ChatMessageView, ChatProjectRef, ChatReplyRef, ChatRich } from '@/types';
import { applyMessage, clearUnread, messagesKey, replaceMessage, type MessagePageView } from '@/utils/chat-cache';
import { encryptForSend, RECALLED_TEXT, toMessageView } from '@/utils/chat-decrypt';
import { canForward } from '@/utils/chat-forward';
import { receiptText } from '@/utils/chat-receipts';
import { SeenAvatars } from './seen-avatars';
import { TypingIndicator, useTypingUserIds } from './typing-indicator';
import { MessageHistoryDrawer } from './message-history-drawer';
import { avatarOf, memberCountOf, titleOf } from '@/utils/chat-conversation';
import { endsRun, GAP_MS, JOIN_MS, stampLabel } from '@/utils/chat-format';
import { ApexConsent } from './apex-consent';
import { Composer } from './composer';
import type { Staged } from './composer-staged';
import { MessageBubble } from './message-bubble';
import { PendingMessage } from './pending-message';
import { SelectionBar } from './selection-bar';
import { useApex } from './use-apex';
import { MessagesSkeleton } from './messages-skeleton';
import { MessageSearchPanel } from './message-search-panel';
import { useChatCall } from '@/components/chat-call/chat-call-context';
import { GroupCallBanner } from '@/components/chat-call/group/group-call-banner';
import { useGroupCallState } from '@/components/chat-call/group/use-group-call-state';
import { useMessageSearch } from './use-message-search';

interface Props {
  conversation: ChatConversationView;
  meId: string;
  canSend: boolean;
  /** Người đang online (chấm xanh, dòng trạng thái ở đầu khung) */
  onlineIds: Set<string>;
  onBack: () => void;
  /** Có thì hiện nút gọi thoại/video (cuộc 1-1, có quyền `chat:call`) */
  onCall?: (video: boolean) => void;
  /** Có quyền xem dự án: bật lệnh /duan và mở được thẻ dự án trong tin */
  canViewProjects?: boolean;
  /** Chỉ dùng cho nhóm và phòng khách: bật/tắt cột thông tin */
  infoOpen?: boolean;
  onToggleInfo?: () => void;
  /** Bấm khối ảnh + tên ở đầu khung: mở thông tin cuộc trò chuyện (có ô Tìm tin) */
  onOpenInfo?: () => void;
  /** Đang mở tìm tin; nơi gọi giữ trạng thái (ngăn thông tin cũng mở được) */
  searchOpen?: boolean;
  onSearchOpen?: (open: boolean) => void;
  /** Cột bên phải để đặt khung tìm kiếm; không có (màn hẹp) thì phủ lên khung chat */
  searchHost?: HTMLElement | null;
  /** Cửa sổ chat nhanh tự vẽ đầu khung riêng */
  hideHeader?: boolean;
  /** Avatar người gửi tròn hoàn toàn (cửa sổ chat nhỏ) */
  roundAvatars?: boolean;
  /** Đã báo "đã đọc" lên máy chủ xong (làm mới số chưa đọc ở nơi khác) */
  onMarkedRead?: () => void;
  /** Có thì menu tin có "Chuyển tiếp"; nơi gọi mở hộp chọn cuộc trò chuyện đích, gửi xong thì gọi `onDone` */
  onForward?: (messages: ChatMessageView[], onDone?: () => void) => void;
  /** Tệp app khác chia sẻ vào cuộc này, chuyển cho ô soạn */
  takeShared?: () => File[] | null;
}

const LOAD_OLDER_PX = 160;
const NEAR_BOTTOM_PX = 80;
/** Tối đa số trang tải thêm khi nhảy tới một tin rất cũ */
const MAX_JUMP_PAGES = 200;

// Tìm dự án để đính kèm (API tự lọc theo phạm vi quyền của người dùng); định nghĩa ngoài component để tham chiếu ổn định
const loadLinkPreview = async (url: string): Promise<ChatLinkPreview | null> => {
  const data = await getChatLinkPreview(hrefOf(url));
  if (!data) return null;
  const picture = data.image ? await shrinkPreviewImage(data.image) : null;
  return { url, title: data.title, description: data.description, ...picture };
};

const searchProjects = async (query: string): Promise<ChatProjectRef[]> => {
  const page = await getProjects({ search: query || undefined, limit: 6 });
  return page.items.map((p) => ({ id: p.id, code: p.code, name: p.name, status: p.status }));
};
// Tin có chữ để chép (tin tệp và cuộc gọi thì không)
const hasCopyText = (m: ChatMessageView) => !!m.text?.trim() && !m.file && !m.call;
// Khớp EDIT_WINDOW ở máy chủ (chat_message.py)
const EDIT_WINDOW_MS = 15 * 60 * 1000;

export function ConversationView({ conversation, meId, canSend, onlineIds, onBack, onCall, canViewProjects, infoOpen, onToggleInfo, onOpenInfo, searchOpen = false, onSearchOpen, searchHost, hideHeader, roundAvatars, onMarkedRead, onForward, takeShared }: Props) {
  const queryClient = useQueryClient();
  const { can } = useCan();
  const meAvatar = useMeStore((s) => s.me?.user?.avatar);
  // Loại bản ghi người này được xem: quyết định lệnh nào hiện và thẻ nào bấm mở được
  const itemKinds = useMemo(() => CHAT_ITEM_ORDER.filter((k) => can(CHAT_ITEM_KINDS[k].permission)), [can]);
  const canOpenItem = (kind: ChatItemKind) => itemKinds.includes(kind);
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const markedRef = useRef(0);
  const [seenId, setSeenId] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  const [sendError, setSendError] = useState('');
  const [editing, setEditing] = useState<ChatMessageView | null>(null);
  const [historyOf, setHistoryOf] = useState<ChatMessageView | null>(null);
  const [recalling, setRecalling] = useState<ChatMessageView | null>(null);
  const [recallPending, setRecallPending] = useState(false);
  // Chọn nhiều tin: null = không ở chế độ chọn
  const [selected, setSelected] = useState<ReadonlySet<number> | null>(null);
  const [bulkRecalling, setBulkRecalling] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatReplyRef | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [searchText, setSearchText] = useState('');
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  const isGroup = conversation.kind !== 'direct';
  const isGuestRoom = conversation.kind === 'guest';
  const senderNames = useMemo(
    () =>
      new Map([
        ...conversation.members.map((m) => [m.id, m.fullName || 'Người dùng'] as const),
        ...conversation.guests.map((g) => [`g:${g.id}`, g.displayName] as const),
      ]),
    [conversation.members, conversation.guests],
  );
  const typingIds = useTypingUserIds(conversation.id, meId);
  // Báo "đang soạn" tối đa 3 giây một lần
  const lastTypingSent = useRef(0);
  const notifyTyping = () => {
    const now = Date.now();
    if (now - lastTypingSent.current < 3000) return;
    lastTypingSent.current = now;
    void sendChatTyping(conversation.id).catch(() => undefined);
  };
  const senderAvatars = useMemo(
    () =>
      new Map<string, { name: string; src?: string }>([
        ...conversation.members.map((m) => [m.id, { name: m.fullName || 'Người dùng', src: m.avatar ? getFileUrl(m.avatar) : undefined }] as const),
        ...(conversation.peer
          ? [
              [
                conversation.peer.id,
                {
                  name: conversation.peer.fullName || 'Người dùng',
                  src: conversation.peer.avatar ? getFileUrl(conversation.peer.avatar) : undefined,
                },
              ] as const,
            ]
          : []),
        ...conversation.guests.map((g) => [`g:${g.id}`, { name: g.displayName }] as const),
      ]),
    [conversation.members, conversation.peer, conversation.guests],
  );
  const typingPeople = typingIds.flatMap((id) => {
    const person = senderAvatars.get(id);
    return person ? [{ id, ...person }] : [];
  });
  const readable = !!conversation.wrappedConvKey;
  // Gọi nhóm (nhóm nội bộ, phòng khách): người có quyền gọi, máy chủ đã bật. Cuộc 1-1 do trang cha truyền `onCall`
  const { canCall, call, groupCall } = useChatCall();
  const groupCallState = useGroupCallState(conversation.id, canCall && isGroup && readable).data;
  const inThisGroupCall = groupCall.activeId === conversation.id;
  const startCall =
    onCall ?? (groupCallState?.enabled && !call && groupCall.activeId === null ? (video: boolean) => groupCall.join(conversation, video) : undefined);
  const peerOnline = !isGroup && !!conversation.peer && onlineIds.has(conversation.peer.id);
  const onlineMembers = isGroup ? conversation.members.filter((m) => onlineIds.has(m.id)).length : 0;
  const apex = useApex({ conversation, meId, canSend, readable, onNotice: setSendError });

  const messagesQuery = useInfiniteQuery({
    queryKey: messagesKey(conversation),
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }): Promise<MessagePageView> => {
      const page = await getChatMessages(conversation.id, pageParam);
      return { hasMore: page.hasMore, items: await Promise.all(page.items.map((m) => toMessageView(conversation, m))) };
    },
    getNextPageParam: (last) => (last.hasMore ? last.items[last.items.length - 1]?.id : undefined),
  });

  // Các trang xếp mới nhất trước; đảo lại để hiện theo thứ tự thời gian
  const messages = useMemo(
    () =>
      (messagesQuery.data?.pages ?? [])
        .flatMap((p) => p.items)
        .slice()
        .reverse(),
    [messagesQuery.data],
  );
  // Tin đang gửi nền của cuộc này. Tin thật đã về (WebSocket hoặc phản hồi) thì ẩn bản chờ
  const outbox = useChatOutboxStore(useShallow((s) => s.items.filter((i) => i.conversationId === conversation.id)));
  const arrived = useMemo(() => {
    const found = new Map<number, ChatMessageView>();
    for (const i of outbox) {
      const { attachmentId, sentAfter } = i;
      if (attachmentId === null && sentAfter === null) continue;
      const message = messages.find((m) =>
        attachmentId !== null ? m.attachmentId === attachmentId : i.kind === 'text' && sentAfter !== null && m.id > sentAfter && m.senderId === meId && m.text === i.label,
      );
      if (message) found.set(i.localId, message);
    }
    return found;
  }, [outbox, messages, meId]);
  const pending = outbox.filter((i) => !arrived.has(i.localId));
  // Phản hồi bị đứt nhưng tin đã tới máy chủ: gỡ khỏi hàng gửi để không kẹt và không gửi lại thành hai tin
  useEffect(() => {
    for (const i of outbox) {
      const message = arrived.get(i.localId);
      if (message && (i.state === 'error' || i.state === 'waiting')) confirmQueuedMessage(i.localId, message);
    }
  }, [outbox, arrived]);
  const isEmptyChat = !messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 && pending.length === 0;
  const lastId = messages[messages.length - 1]?.id ?? 0;
  // Mốc tin lúc mở cuộc trò chuyện: chỉ tin có id lớn hơn mốc (tin mới đến) mới nảy ra; tin cũ và tin tải thêm thì không
  const [baseId, setBaseId] = useState<number | null>(null);
  if (baseId === null && messagesQuery.isSuccess) setBaseId(lastId);
  const lastIncomingId = [...messages].reverse().find((m) => m.senderId !== meId)?.id ?? 0;

  // Tự cuộn xuống đáy khi có tin mới, trừ khi người dùng đang đọc tin cũ.
  // Cuộn ngay rồi trượt nội dung từ chỗ cũ lên (FLIP): mượt mà không phải chạy `scroll` theo từng khung hình
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el || !stickRef.current) return;
    const before = el.scrollTop;
    el.scrollTop = el.scrollHeight;
    const moved = el.scrollTop - before;
    // Lúc mở cuộc trò chuyện (chưa có mốc) thì đứng ngay ở đáy, không trượt
    if (baseId === null || lastId <= baseId || moved <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    contentRef.current?.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi tin cuối đổi
  }, [lastId]);

  // Tin chờ mới xếp vào cuối: đang ở đáy thì giữ ở đáy
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [pending.length]);

  // Ảnh giải mã xong mới có chiều cao thật: đang ở đáy thì giữ ở đáy (sự kiện load không nổi bọt, nghe ở pha bắt)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onLoad = () => {
      if (stickRef.current) el.scrollTop = el.scrollHeight;
    };
    el.addEventListener('load', onLoad, true);
    return () => el.removeEventListener('load', onLoad, true);
  }, []);

  // Bàn phím ảo bật lên hoặc ô nhập cao thêm làm khung tin co lại: đẩy tin lên để tin cuối không bị che
  useKeepScrollOnResize(listRef, stickRef);

  // Đánh dấu đã đọc khi đang mở cuộc trò chuyện và có tin mới từ người kia
  useEffect(() => {
    if (!lastIncomingId || lastIncomingId <= markedRef.current) return;
    markedRef.current = lastIncomingId;
    clearUnread(queryClient, conversation.id);
    markChatRead(conversation.id, lastIncomingId)
      .then(() => onMarkedRead?.())
      .catch(() => {
        markedRef.current = 0;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onMarkedRead chỉ là cú gọi báo ra ngoài
  }, [lastIncomingId, conversation.id, queryClient]);

  // Lăn gần đầu danh sách thì tự tải tin cũ hơn; nhớ chiều cao cũ để giữ nguyên chỗ đang đọc sau khi tin chen vào phía trên
  const anchorRef = useRef<{ height: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = listRef.current;
    const anchor = anchorRef.current;
    if (!el || !anchor) return;
    anchorRef.current = null;
    el.scrollTop = el.scrollHeight - anchor.height + anchor.top;
  }, [messages.length]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    if (el.scrollTop < LOAD_OLDER_PX && messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) {
      anchorRef.current = { height: el.scrollHeight, top: el.scrollTop };
      void messagesQuery.fetchNextPage();
    }
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    stickRef.current = nearBottom;
    setAtBottom(nearBottom);
    if (nearBottom) setSeenId(lastId);
  };

  const onSent = (message: ChatMessageView) => {
    setSendError('');
    setReplyTo(null);
    stickRef.current = true;
    setAtBottom(true);
    applyMessage(queryClient, conversation, message, meId, true);
  };

  const send = useMutation({
    mutationFn: async ({ text, rich }: { text: string; rich: ChatRich }): Promise<ChatMessageView> => {
      const full = richMessageText(text, { ...rich, reply: replyTo ?? undefined });
      const saved = await sendChatMessage(conversation.id, await encryptForSend(conversation, meId, full));
      return withRich({ ...saved, text: full });
    },
    onSuccess: onSent,
    onError: () => setSendError('Gửi lỗi, bấm Gửi để thử lại'),
  });

  // Tin thoại là một tệp âm thanh đã ghi (mã hóa ở máy, tải bản mã lên), gửi ngay chứ không qua hàng đợi
  const sendVoice = async (voice: VoiceResult) => {
    const ext = voice.mime.includes('mp4') ? 'm4a' : voice.mime.includes('ogg') ? 'ogg' : 'webm';
    const file = new File([voice.blob], `thoai-${Date.now()}.${ext}`, { type: voice.mime });
    setSendError('');
    try {
      const uploaded = await uploadFile(
        conversation.id,
        file,
        { onProgress: () => undefined, signal: new AbortController().signal },
        { reply: replyTo ?? undefined, meta: { duration: voice.seconds, peaks: await voicePeaks(voice.blob) } },
      );
      onSent(await sendUploadedFile(conversation, meId, uploaded));
    } catch (error) {
      setSendError(fileErrorText(chatErrorCode(error)));
      throw error;
    }
  };

  // Ảnh/tệp và chữ đi kèm: xếp vào hàng gửi nền rồi trả ô soạn ngay. Chữ gọi APEX vẫn hỏi đồng ý trước khi nhận
  const queueFiles = (files: Staged[], text: string, rich: ChatRich, preview: Promise<ChatLinkPreview | undefined>): Promise<void> =>
    new Promise((accept, reject) => {
      const reply = replyTo ?? undefined;
      const inputs = files.map<OutboxInput<ChatMessageView>>((f) => ({
        conversationId: conversation.id,
        kind: f.kind,
        label: f.name,
        ready: f.ready,
        previewUrl: f.url,
        upload: (file, options) => uploadFile(conversation.id, file, options, { reply }),
      }));
      const submit = (all: OutboxInput<ChatMessageView>[]) => {
        setSendError('');
        setReplyTo(null);
        stickRef.current = true;
        setAtBottom(true);
        queueChatMessages(conversation, meId, all);
        accept();
      };
      if (!text && !rich.project && !rich.item) return submit(inputs);
      const sendText = (value: string, extra: ChatRich) =>
        new Promise<ChatMessageView>((onDone) =>
          submit([
            ...inputs,
            {
              conversationId: conversation.id,
              kind: 'text',
              label: value || (extra.project ? projectLabel(extra.project) : extra.item ? itemLabel(extra.item) : ''),
              body: async () => richMessageText(value, { ...extra, reply, preview: await preview }),
              onSent: onDone,
            },
          ]),
        );
      apex.wrapSend(sendText)(text, rich).catch(reject);
    });

  // Cuộn tới một tin và làm đậm bong bóng cho dễ thấy (tin gốc của trích dẫn, kết quả tìm kiếm). Tin ở trang cũ chưa tải thì tải dần tới khi có
  const jumpTo = async (messageId: number) => {
    const find = () => listRef.current?.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`);
    const loadedPages = () => queryClient.getQueryData<InfiniteData<MessagePageView>>(messagesKey(conversation))?.pages ?? [];
    const has = () => loadedPages().some((p) => p.items.some((m) => m.id === messageId));
    stickRef.current = false;
    for (let n = 0; !has() && loadedPages().at(-1)?.hasMore && n < MAX_JUMP_PAGES; n += 1) await messagesQuery.fetchNextPage();
    // Chờ khung vẽ xong các tin mới tải rồi mới đo vị trí
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const el = find();
    if (!el) {
      setSendError('Không tìm thấy tin này (có thể đã bị thu hồi).');
      return;
    }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    // Bỏ rồi gắn lại (kèm đo để trình duyệt tính lại) thì bấm lần nữa hiệu ứng chạy lại từ đầu; xong thì gỡ để không đè lên chế độ chọn
    el.removeAttribute('data-flash');
    void el.offsetWidth;
    el.setAttribute('data-flash', '');
    el.addEventListener('animationend', () => el.removeAttribute('data-flash'), { once: true });
  };

  const debouncedQuery = useDebounce(searchText, 250);
  const search = useMessageSearch(conversation, searchOpen, debouncedQuery, messages);
  const searchSenders = [
    { value: meId, label: 'Bạn', avatar: meAvatar ? getFileUrl(meAvatar) : undefined },
    ...[...conversation.members, ...(conversation.peer ? [conversation.peer] : [])].map((m) => ({
      value: m.id,
      label: m.fullName || 'Người dùng',
      avatar: m.avatar ? getFileUrl(m.avatar) : undefined,
    })),
    ...conversation.guests.map((g) => ({ value: `g:${g.id}`, label: g.displayName })),
  ];
  const searchPanel = searchOpen && !hideHeader && (
    <MessageSearchPanel
      query={searchText}
      onQuery={setSearchText}
      results={search.results}
      searching={search.scanning || searchText !== debouncedQuery}
      senders={searchSenders}
      now={now}
      onPick={(messageId) => {
        // Màn hẹp: khung tìm đang che tin nhắn nên đóng lại, từ khóa vẫn giữ cho lần mở sau
        if (!searchHost) onSearchOpen?.(false);
        void jumpTo(messageId);
      }}
      onClose={() => {
        setSearchText('');
        onSearchOpen?.(false);
      }}
    />
  );

  // Mốc giờ để ẩn nút "Sửa" khi hết 15 phút
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const saveEdit = async (text: string, mentions: ChatMention[]) => {
    if (!editing || text === editing.text) return;
    setSendError('');
    try {
      // Giữ trích dẫn và dự án của tin gốc; tag chỉ giữ người còn được nhắc trong nội dung mới
      const full = richMessageText(text, { reply: editing.reply ?? undefined, project: editing.project ?? undefined, item: editing.item ?? undefined, preview: editing.preview, mentions });
      const saved = await updateChatMessage(conversation.id, editing.id, await encryptForSend(conversation, meId, full));
      replaceMessage(queryClient, conversation, withRich({ ...saved, text: full }));
    } catch (error) {
      const code = chatErrorCode(error);
      setSendError(
        code === 'EDIT_WINDOW_PASSED'
          ? 'Đã quá 15 phút, không sửa được nữa.'
          : code === 'MESSAGE_RECALLED'
            ? 'Tin này đã được thu hồi.'
            : 'Sửa lỗi, bấm Lưu để thử lại.',
      );
      throw error;
    }
  };

  // Thả/gỡ cảm xúc: máy chủ trả về danh sách cảm xúc mới, ghép vào tin đã giải mã đang có
  const react = async (message: ChatMessageView, emoji: string) => {
    try {
      const saved = await reactChatMessage(conversation.id, message.id, emoji);
      replaceMessage(queryClient, conversation, { ...message, reactions: saved.reactions ?? [] });
    } catch {
      setSendError('Không thả được cảm xúc, thử lại sau.');
    }
  };

  const runRecall = async () => {
    if (!recalling) return;
    setRecallPending(true);
    try {
      const saved = await recallChatMessage(conversation.id, recalling.id);
      replaceMessage(queryClient, conversation, { ...saved, text: RECALLED_TEXT });
      if (editing?.id === recalling.id) setEditing(null);
      setRecalling(null);
    } catch {
      setSendError('Không thu hồi được, thử lại sau.');
      setRecalling(null);
    } finally {
      setRecallPending(false);
    }
  };

  const selectable = (m: ChatMessageView) => !m.recalledAt && m.text !== null;
  // Lọc theo danh sách đang có: tin bị người khác thu hồi trong lúc chọn thì tự rời khỏi lựa chọn
  const picked = selected ? messages.filter((m) => selected.has(m.id) && selectable(m)) : [];
  const stopSelecting = () => {
    setSelected(null);
    setBulkRecalling(false);
  };
  const toggleSelected = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const selecting = selected !== null;
  useEffect(() => {
    if (!selecting) return;
    // Đang mở ngăn chuyển tiếp hay hộp xác nhận thì Esc thuộc về lớp đó
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role="dialog"],[role="alertdialog"]') && setSelected(null);
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [selecting]);

  const copySelected = async () => {
    const texts = picked.filter(hasCopyText);
    if (!(await copyText(texts.map((m) => m.text).join('\n')))) return setSendError('Không sao chép được, hãy thử lại.');
    showSuccessToast(`Đã sao chép ${texts.length} tin nhắn`);
    stopSelecting();
  };

  const runBulkRecall = async () => {
    setRecallPending(true);
    const failed = new Set<number>();
    for (const message of picked) {
      try {
        const saved = await recallChatMessage(conversation.id, message.id);
        replaceMessage(queryClient, conversation, { ...saved, text: RECALLED_TEXT });
        if (editing?.id === message.id) setEditing(null);
      } catch {
        failed.add(message.id);
      }
    }
    setRecallPending(false);
    setBulkRecalling(false);
    if (failed.size === 0) return stopSelecting();
    setSelected(failed); // giữ lại các tin lỗi để bấm Thu hồi lại
    setSendError(`Không thu hồi được ${failed.size} tin, thử lại sau.`);
  };

  // Trả lời: mọi tin đọc được; Sửa/Thu hồi: chỉ tin của mình. Cần quyền nhắn tin
  const actionsFor = (message: ChatMessageView) => {
    if (!readable || message.recalledAt || message.text === null) return undefined;
    // Sao chép: ai đọc được tin cũng chép được (kể cả không có quyền nhắn); tin tệp/cuộc gọi không có chữ để chép
    const select = [{ label: 'Chọn', icon: <CircleCheck size={16} />, onClick: () => setSelected(new Set([message.id])) }];
    const copy =
      hasCopyText(message)
        ? [
            {
              label: 'Sao chép',
              icon: <Copy size={16} />,
              onClick: () => void copyText(message.text ?? '').then((ok) => (ok ? showSuccessToast('Đã sao chép tin nhắn') : setSendError('Không sao chép được, hãy thử chọn chữ rồi chép'))),
            },
          ]
        : [];
    if (!canSend) return [...copy, ...select];
    const reply = message.call
      ? []
      : [
          {
            label: 'Trả lời',
            icon: <CornerUpLeft size={16} />,
            onClick: () =>
              setReplyTo(replyRefOf(message, message.apex?.role === 'reply' ? 'APEX' : message.senderId === meId ? 'Bạn' : (senderAvatars.get(message.senderId)?.name ?? 'Người dùng'))),
          },
        ];
    const forward =
      onForward && canForward(message)
        ? [{ label: 'Chuyển tiếp', icon: <Forward size={16} />, onClick: () => onForward([message]) }]
        : [];
    if (message.senderId !== meId) return [...reply, ...copy, ...forward, ...select];
    const editable = !message.apex && !message.file && !message.call && !message.attachmentId && now - +new Date(message.createdAt) <= EDIT_WINDOW_MS;
    return [
      ...reply,
      ...copy,
      ...forward,
      ...(editable
        ? [
            {
              label: 'Sửa tin nhắn',
              icon: <Pencil size={16} />,
              onClick: () => {
                setReplyTo(null);
                setEditing(message);
              },
            },
          ]
        : []),
      ...select,
      { label: 'Thu hồi', icon: <Undo2 size={16} />, danger: true, onClick: () => setRecalling(message) },
    ];
  };

  const lastMineId = [...messages].reverse().find((m) => m.senderId === meId && !m.recalledAt)?.id ?? 0;

  const jumpToBottom = () => {
    const el = listRef.current;
    if (!el) return;
    stickRef.current = true;
    setAtBottom(true);
    el.scrollTop = el.scrollHeight;
    setSeenId(lastId);
  };

  const hasNewBelow = !atBottom && lastId > seenId && messages[messages.length - 1]?.senderId !== meId;

  return (
    <div data-drop-zone className="relative flex h-full min-h-0 flex-col">
      {!hideHeader && (
      <header className="flex flex-none items-center gap-1 border-b border-slate-200 bg-white px-2 py-2 md:px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại danh sách"
          className="inline-flex size-11 flex-none items-center justify-center rounded-full text-primary active:bg-slate-100 md:hidden"
        >
          <ArrowLeft size={20} />
        </button>
        {/* Bấm cả khối tên (từ md có ảnh) để vào trang thông tin (tìm tin, ghim, thành viên…) */}
        <button
          type="button"
          onClick={onOpenInfo ?? onToggleInfo}
          disabled={!onOpenInfo && !onToggleInfo}
          aria-label={`Thông tin ${name}`}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control py-0.5 text-left max-md:px-1 enabled:cursor-pointer enabled:active:bg-slate-100 enabled:md:hover:bg-slate-50"
        >
          <span className="hidden flex-none md:flex">
            <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="md" status={peerOnline ? 'online' : undefined} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold leading-tight text-slate-900">{name}</span>
            {isGroup ? (
              <span className="block truncate text-[11px] leading-tight text-slate-500">
                {memberCountOf(conversation)} thành viên{isGuestRoom && ` · ${conversation.guests.length} khách`}
                {onlineMembers > 0 && ` · ${onlineMembers} đang hoạt động`}
              </span>
            ) : (
              peerOnline && <span className="block truncate text-[11px] leading-tight text-emerald-700">Đang hoạt động</span>
            )}
          </span>
        </button>
        {startCall && (
          <>
            <IconAction label="Gọi thoại" onClick={() => startCall(false)} className="size-9 text-primary">
              <Phone size={20} />
            </IconAction>
            <IconAction label="Gọi video" onClick={() => startCall(true)} className="size-9 text-primary">
              <Video size={20} />
            </IconAction>
          </>
        )}
        {onSearchOpen && (
          <IconAction label="Tìm trong cuộc trò chuyện" aria-pressed={searchOpen} onClick={() => onSearchOpen(!searchOpen)} className="size-9 text-primary">
            <Search size={20} />
          </IconAction>
        )}
        {onToggleInfo && (
          // Màn rộng: ẩn/hiện cột bên phải; màn hẹp: mở ngăn thông tin, như bấm vào tên
          <IconAction label={infoOpen ? 'Ẩn thông tin' : 'Xem thông tin'} aria-pressed={infoOpen} onClick={onToggleInfo} className="size-9 text-primary">
            <Info size={20} />
          </IconAction>
        )}
      </header>
      )}

      {groupCallState?.call && !inThisGroupCall && (
        <GroupCallBanner call={groupCallState.call} onJoin={() => groupCall.join(conversation, groupCallState.call!.video)} />
      )}

      {searchPanel && (searchHost ? createPortal(searchPanel, searchHost) : <div className="absolute inset-0 z-30">{searchPanel}</div>)}

      <div className="relative min-h-0 flex-1">
        {isEmptyChat && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
            <MessageCircle size={40} className="text-slate-400" aria-hidden />
            <p className="text-sm font-medium text-slate-900">Chưa có tin nhắn</p>
            <p className="max-w-xs text-sm text-slate-600">
              Hãy gửi lời chào. Tin nhắn được mã hóa, chỉ {isGuestRoom ? 'người trong phòng này' : isGroup ? 'thành viên trong nhóm' : 'hai bạn'} đọc được.
            </p>
          </div>
        )}
        <div ref={listRef} onScroll={onScroll} className="h-full overflow-y-auto overflow-x-hidden px-3 py-3 md:px-4">
          {!readable && (
            <p className="mb-3 rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {isGroup
                ? 'Bạn đã đặt lại mã chat nên không đọc và không nhắn được trong nhóm này nữa.'
                : `Bạn đã đặt lại mã chat nên tin cũ không đọc được. Nhờ ${name} mở lại cuộc trò chuyện này từ phía họ để nhắn tiếp.`}
            </p>
          )}
          {messagesQuery.isLoading && <MessagesSkeleton />}
          <TabState
            loading={false}
            error={messagesQuery.isError}
            onRetry={() => messagesQuery.refetch()}
            empty={false}
            emptyText=""
          >
            {messagesQuery.hasNextPage && (
              <div className="flex justify-center pb-2">
                <Button variant="ghost" loading={messagesQuery.isFetchingNextPage} onClick={() => messagesQuery.fetchNextPage()}>
                  Xem tin cũ hơn
                </Button>
              </div>
            )}
            <div ref={contentRef}>
            <AntdImage.PreviewGroup>
              {messages.map((message, index) => {
                const prev = messages[index - 1];
                const stamp = !prev || +new Date(message.createdAt) - +new Date(prev.createdAt) >= GAP_MS;
                const joined = !stamp && prev.senderId === message.senderId && +new Date(message.createdAt) - +new Date(prev.createdAt) < JOIN_MS;
                const isLast = index === messages.length - 1;
                // Dưới tin cuối của mình: avatar những người đã xem; chưa ai xem thì chữ Đã gửi / Đã nhận
                const readers =
                  message.id === lastMineId
                    ? conversation.receipts
                        .filter((r) => (r.readId ?? 0) >= message.id)
                        .map((r) => ({ id: r.userId, ...(senderAvatars.get(r.userId) ?? { name: 'Người dùng' }) }))
                    : [];
                const receipt = message.id === lastMineId && readers.length === 0 ? receiptText(conversation, message.id) : null;
                return (
                  <div key={message.id}>
                    {stamp && <p className="my-3 text-center text-xs tabular-nums text-slate-500">{stampLabel(message.createdAt)}</p>}
                    {/* Đang chọn: lớp phủ cả hàng nhận cú bấm, chặn menu, vuốt và liên kết; chỉ bong bóng của tin được chọn đậm lên */}
                    <div className={cn('relative', selected?.has(message.id) && '[&_[data-bubble]]:relative [&_[data-bubble]]:brightness-90 [&_[data-bubble]]:after:pointer-events-none [&_[data-bubble]]:after:absolute [&_[data-bubble]]:after:inset-0 [&_[data-bubble]]:after:z-10 [&_[data-bubble]]:after:rounded-[inherit] [&_[data-bubble]]:after:border-2 [&_[data-bubble]]:after:border-primary')}>
                    {selected && selectable(message) && (
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={selected.has(message.id)}
                        aria-label={`Chọn tin: ${message.text?.slice(0, 60) || 'Tin nhắn'}`}
                        onClick={() => toggleSelected(message.id)}
                        className="absolute inset-0 z-30 cursor-pointer rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      />
                    )}
                    <div inert={!!selected}>
                    <MessageBubble
                      message={message}
                      mine={message.senderId === meId}
                      meId={meId}
                      joined={joined}
                      // Tin vừa thay cho bản chờ thì hiện tại chỗ, không nảy ra lần nữa
                      animateIn={baseId !== null && message.id > baseId && !(message.attachmentId && outbox.some((i) => i.attachmentId === message.attachmentId))}
                      senderName={
                        isGroup && message.senderId !== meId
                          ? (senderNames.get(message.senderId) ?? (message.senderId.startsWith('g:') ? 'Khách đã thu hồi' : 'Người dùng'))
                          : undefined
                      }
                      senderTag={message.senderId.startsWith('g:') ? 'Khách' : undefined}
                      avatar={senderAvatars.get(message.senderId) ?? { name: message.senderId.startsWith('g:') ? 'Khách' : 'Người dùng' }}
                      showAvatar={endsRun(messages, index)}
                      roundAvatar={roundAvatars}
                      showTime={isLast}
                      timeNote={isLast ? receipt : undefined}
                      loadAttachment={getChatAttachment}
                      actions={actionsFor(message)}
                      onJumpTo={jumpTo}
                      canOpenProject={!!canViewProjects}
                      canOpenItem={canOpenItem}
                      onReact={canSend && readable && !message.call ? (emoji) => void react(message, emoji) : undefined}
                      onShowHistory={() => setHistoryOf(message)}
                      apex={isGuestRoom ? undefined : apex.bubble}
                    />
                    </div>
                    </div>
                    {message.id === lastMineId && !isLast && receipt && <p className="mt-0.5 pr-1 text-right text-xs text-slate-500">{receipt}</p>}
                    <SeenAvatars people={readers} />
                  </div>
                );
              })}
            </AntdImage.PreviewGroup>
            {pending.map((item) => (
              <PendingMessage key={item.localId} item={item} />
            ))}
            </div>
          </TabState>
        </div>
        {hasNewBelow && (
          <button
            type="button"
            onClick={jumpToBottom}
            className="absolute bottom-3 left-1/2 inline-flex h-9 -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-sm font-medium text-primary shadow-sm"
          >
            <ArrowDown size={14} aria-hidden /> Tin mới
          </button>
        )}
      </div>

      <TypingIndicator people={typingPeople} />
      {selected && (
        <SelectionBar
          count={picked.length}
          onCopy={() => void copySelected()}
          canCopy={picked.some(hasCopyText)}
          onForward={onForward ? () => onForward(picked.filter(canForward), stopSelecting) : undefined}
          canForwardAny={picked.some(canForward)}
          onRecall={canSend && readable ? () => setBulkRecalling(true) : undefined}
          allMine={picked.every((m) => m.senderId === meId)}
          onClose={stopSelecting}
        />
      )}
      {/* Chỉ ẩn, không gỡ: giữ nội dung đang soạn dở */}
      <div className={cn('flex-none', selected && 'hidden')}>
      <Composer
        key={editing?.id ?? 'new'}
        onTyping={canSend && readable ? notifyTyping : undefined}
        editing={
          editing ? { initialText: editing.text ?? '', mentions: editing.mentions, onSave: saveEdit, onCancel: () => setEditing(null) } : undefined
        }
        disabled={!canSend || !readable}
        disabledReason={!canSend ? 'Bạn chưa được phép nhắn tin.' : undefined}
        error={sendError}
        onSend={apex.wrapSend((text, rich) => {
          setSendError('');
          return send.mutateAsync({ text, rich });
        })}
        apex={apex.enabled}
        onQueue={canSend && readable ? queueFiles : undefined}
        onSendVoice={canSend && readable ? sendVoice : undefined}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        mentionables={
          isGroup
            ? [
                ...conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar ? getFileUrl(m.avatar) : undefined })),
                ...conversation.guests.map((g) => ({ id: `g:${g.id}`, name: g.displayName })),
              ]
            : undefined
        }
        searchProjects={canViewProjects && !isGuestRoom ? searchProjects : undefined}
        searchItems={!isGuestRoom && itemKinds.length > 0 ? { kinds: itemKinds, search: searchChatItems } : undefined}
        onNotice={setSendError}
        loadPreview={canSend && readable ? loadLinkPreview : undefined}
        takeShared={takeShared}
      />
      </div>
      <MessageHistoryDrawer conversation={conversation} message={historyOf} onClose={() => setHistoryOf(null)} />
      <ApexConsent {...apex.consent} />
      <AnimatePresence>
        {bulkRecalling && picked.length > 0 && (
          <MessageConfirm title={`Thu hồi ${picked.length} tin nhắn`} confirmLabel="Thu hồi" pending={recallPending} onClose={() => setBulkRecalling(false)} onConfirm={runBulkRecall}>
            Các tin này sẽ bị xóa khỏi cuộc trò chuyện của mọi người, kể cả các bản đã sửa và ảnh hoặc tệp đính kèm. Không hoàn tác được.
          </MessageConfirm>
        )}
        {recalling && (
          <MessageConfirm title="Thu hồi tin nhắn" confirmLabel="Thu hồi" pending={recallPending} onClose={() => setRecalling(null)} onConfirm={runRecall}>
            Tin nhắn sẽ bị xóa khỏi cuộc trò chuyện của cả hai bên, kể cả các bản đã sửa và ảnh hoặc tệp đính kèm. Không hoàn tác được.
          </MessageConfirm>
        )}
      </AnimatePresence>
    </div>
  );
}
