'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, Copy, CornerUpLeft, Forward, Info, MessageCircle, Pencil, Phone, Undo2, Video } from 'lucide-react';
import {
  chatErrorCode,
  getChatAttachment,
  getChatMessages,
  markChatRead,
  reactChatMessage,
  recallChatMessage,
  sendChatMessage,
  updateChatMessage,
  uploadChatAttachment,
} from '@/actions/chat';
import { Image as AntdImage } from 'antd';
import { Avatar } from '@/components';
import { AnimatePresence } from 'motion/react';
import { Button, IconAction, TabState } from '@/components-remake';
import { getProjects } from '@/actions/project';
import { sendChatTyping } from '@/actions/chat';
import { useCan, useDebounce } from '@/hooks';
import { getFileUrl } from '@/utils/string';
import { copyText } from '@/utils/copy-text';
import { showSuccessToast } from '@/utils/error';
import { CHAT_ITEM_KINDS, CHAT_ITEM_ORDER, searchChatItems } from '@/utils/chat-items';
import { replyRefOf, richMessageText, withRich } from '@/utils/chat-rich';
import type { VoiceResult } from '@/components/chat/voice-recorder';
import { voicePeaks } from '@/utils/chat-voice';
import { encryptFile } from '@/utils/chat-crypto';
import { fileErrorText, fileMessageText, isVideoMime, withFile } from '@/utils/chat-file';
import { videoMeta } from '@/utils/chat-video';
import { useKeepScrollOnResize } from './use-keep-scroll-on-resize';
import { MessageConfirm } from './message-confirm';
import type { ChatConversationView, ChatItemKind, ChatMention, ChatMessageView, ChatProjectRef, ChatReplyRef, ChatRich } from '@/types';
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
import { MessageBubble } from './message-bubble';
import { useApex } from './use-apex';
import { MessagesSkeleton } from './messages-skeleton';
import { MessageSearchBar } from './message-search-bar';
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
  /** Tăng lên mỗi lần nơi khác (ngăn thông tin) yêu cầu mở thanh tìm tin */
  searchSignal?: number;
  /** Cửa sổ chat nhanh tự vẽ đầu khung riêng */
  hideHeader?: boolean;
  /** Avatar người gửi tròn hoàn toàn (cửa sổ chat nhỏ) */
  roundAvatars?: boolean;
  /** Đã báo "đã đọc" lên máy chủ xong (làm mới số chưa đọc ở nơi khác) */
  onMarkedRead?: () => void;
  /** Có thì menu tin có "Chuyển tiếp"; nơi gọi mở hộp chọn cuộc trò chuyện đích */
  onForward?: (message: ChatMessageView) => void;
}

const LOAD_OLDER_PX = 160;
const NEAR_BOTTOM_PX = 80;
/** Tối đa số trang tải thêm khi nhảy tới một tin rất cũ */
const MAX_JUMP_PAGES = 200;

// Tìm dự án để đính kèm (API tự lọc theo phạm vi quyền của người dùng); định nghĩa ngoài component để tham chiếu ổn định
const searchProjects = async (query: string): Promise<ChatProjectRef[]> => {
  const page = await getProjects({ search: query || undefined, limit: 6 });
  return page.items.map((p) => ({ id: p.id, code: p.code, name: p.name, status: p.status }));
};
// Khớp EDIT_WINDOW ở máy chủ (chat_message.py)
const EDIT_WINDOW_MS = 15 * 60 * 1000;

export function ConversationView({ conversation, meId, canSend, onlineIds, onBack, onCall, canViewProjects, infoOpen, onToggleInfo, onOpenInfo, searchSignal = 0, hideHeader, roundAvatars, onMarkedRead, onForward }: Props) {
  const queryClient = useQueryClient();
  const { can } = useCan();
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
  const [replyTo, setReplyTo] = useState<ChatReplyRef | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [searchOpen, setSearchOpen] = useState(false);
  // Có yêu cầu tìm mới từ ngăn thông tin thì mở thanh tìm (đổi state ngay trong lúc render theo mẫu của React, không dùng effect)
  const [seenSearchSignal, setSeenSearchSignal] = useState(searchSignal);
  if (seenSearchSignal !== searchSignal) {
    setSeenSearchSignal(searchSignal);
    setSearchOpen(true);
  }
  const [searchText, setSearchText] = useState('');
  const [cursor, setCursor] = useState({ q: '', i: 0 });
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
    if (isGuestRoom || now - lastTypingSent.current < 3000) return;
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
  const typingPeople = isGuestRoom
    ? []
    : typingIds.flatMap((id) => {
        const person = senderAvatars.get(id);
        return person ? [{ id, ...person }] : [];
      });
  const readable = !!conversation.wrappedConvKey;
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
  const isEmptyChat = !messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0;
  const lastId = messages[messages.length - 1]?.id ?? 0;
  // Mốc tin lúc mở cuộc trò chuyện: chỉ tin có id lớn hơn mốc (tin mới đến) mới nảy ra; tin cũ và tin tải thêm thì không
  const [baseId, setBaseId] = useState<number | null>(null);
  if (baseId === null && messagesQuery.isSuccess) setBaseId(lastId);
  const lastIncomingId = [...messages].reverse().find((m) => m.senderId !== meId)?.id ?? 0;

  // Tự cuộn xuống đáy khi có tin mới, trừ khi người dùng đang đọc tin cũ
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [lastId]);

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

  // Tệp: mã hóa ở máy bằng khóa riêng của tệp -> tải bản mã lên -> gửi tin (đã mã hóa) chứa tên, loại và khóa của tệp
  const sendFile = async (
    file: File,
    { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal },
    extra?: { duration?: number; peaks?: number[]; poster?: string },
  ) => {
    setSendError('');
    try {
      const { blob, key, iv } = await encryptFile(await file.arrayBuffer());
      signal.throwIfAborted();
      const uploaded = await uploadChatAttachment(conversation.id, blob, { onProgress, signal });
      const meta = isVideoMime(file.type) ? { ...(await videoMeta(file)), ...extra } : extra;
      const text = fileMessageText({ name: file.name.slice(0, 200), mime: file.type, size: file.size, key, iv, ...meta }, replyTo ?? undefined);
      const saved = await sendChatMessage(conversation.id, { ...(await encryptForSend(conversation, meId, text)), attachmentId: uploaded.id });
      onSent(withFile(saved, text));
    } catch (error) {
      if (signal.aborted) return; // người dùng bấm hủy; tệp đã lên mà chưa gửi sẽ được job dọn
      setSendError(fileErrorText(chatErrorCode(error)));
      throw error;
    }
  };

  // Tin thoại là một tệp âm thanh đã ghi, đi qua đúng đường gửi tệp (mã hóa ở máy, tải bản mã lên)
  const sendVoice = async (voice: VoiceResult) => {
    const ext = voice.mime.includes('mp4') ? 'm4a' : voice.mime.includes('ogg') ? 'ogg' : 'webm';
    await sendFile(
      new File([voice.blob], `thoai-${Date.now()}.${ext}`, { type: voice.mime }),
      { onProgress: () => undefined, signal: new AbortController().signal },
      { duration: voice.seconds, peaks: await voicePeaks(voice.blob) },
    );
  };

  // Cuộn tới một tin và nháy nền cho dễ thấy (tin gốc của trích dẫn, kết quả tìm kiếm). Tin ở trang cũ chưa tải thì tải dần tới khi có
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
    el.animate([{ backgroundColor: 'rgba(245, 158, 11, 0.35)' }, { backgroundColor: 'transparent' }], { duration: 1800 });
  };

  const debouncedQuery = useDebounce(searchText, 250);
  const search = useMessageSearch(conversation, searchOpen, debouncedQuery, messages);
  const resultIndex = cursor.q === debouncedQuery ? Math.min(cursor.i, Math.max(0, search.results.length - 1)) : 0;
  const goToResult = (i: number) => {
    const hit = search.results[i];
    if (!hit) return;
    setCursor({ q: debouncedQuery, i });
    void jumpTo(hit.id);
  };
  const firstHitId = search.results[0]?.id;
  // Gõ xong từ khóa thì nhảy tới kết quả mới nhất (chỉ tác động DOM, không đặt state)
  useEffect(() => {
    if (searchOpen && firstHitId) void jumpTo(firstHitId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi từ khóa đổi hoặc tìm ra kết quả đầu tiên
  }, [debouncedQuery, firstHitId]);
  const closeSearch = () => {
    setSearchOpen(false);
    setSearchText('');
  };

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
      const full = richMessageText(text, { reply: editing.reply ?? undefined, project: editing.project ?? undefined, item: editing.item ?? undefined, mentions });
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

  // Trả lời: mọi tin đọc được; Sửa/Thu hồi: chỉ tin của mình. Cần quyền nhắn tin, không áp dụng ở phòng khách
  const actionsFor = (message: ChatMessageView) => {
    if (!readable || message.recalledAt || message.text === null) return undefined;
    // Sao chép: ai đọc được tin cũng chép được (kể cả không có quyền nhắn, phòng khách); tin tệp/cuộc gọi không có chữ để chép
    const copy =
      message.text.trim() && !message.file && !message.call
        ? [
            {
              label: 'Sao chép',
              icon: <Copy size={16} />,
              onClick: () => void copyText(message.text ?? '').then((ok) => (ok ? showSuccessToast('Đã sao chép tin nhắn') : setSendError('Không sao chép được, hãy thử chọn chữ rồi chép'))),
            },
          ]
        : [];
    if (!canSend || isGuestRoom) return copy.length ? copy : undefined;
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
      onForward && !isGuestRoom && canForward(message)
        ? [{ label: 'Chuyển tiếp', icon: <Forward size={16} />, onClick: () => onForward(message) }]
        : [];
    if (message.senderId !== meId) return [...reply, ...copy, ...forward];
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
    <div className="flex h-full min-h-0 flex-col">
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
        {/* Bấm cả khối ảnh + tên để vào trang thông tin (tìm tin, ghim, thành viên…) */}
        <button
          type="button"
          onClick={onOpenInfo ?? onToggleInfo}
          disabled={!onOpenInfo && !onToggleInfo}
          aria-label={`Thông tin ${name}`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-control py-0.5 text-left enabled:cursor-pointer enabled:active:bg-slate-100 enabled:md:hover:bg-slate-50"
        >
          <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="md" status={peerOnline ? 'online' : undefined} />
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
        {onCall && (
          <>
            <IconAction label="Gọi thoại" onClick={() => onCall(false)} className="size-9 text-primary">
              <Phone size={20} />
            </IconAction>
            <IconAction label="Gọi video" onClick={() => onCall(true)} className="size-9 text-primary">
              <Video size={20} />
            </IconAction>
          </>
        )}
        {onToggleInfo && (
          // Màn hẹp: bấm khối ảnh + tên là vào thông tin, nên chỉ giữ nút này ở màn rộng (ẩn/hiện cột bên phải)
          <IconAction label={infoOpen ? 'Ẩn thông tin' : 'Xem thông tin'} aria-pressed={infoOpen} onClick={onToggleInfo} className="hidden size-9 text-primary lg:inline-flex">
            <Info size={20} />
          </IconAction>
        )}
      </header>
      )}

      {searchOpen && !hideHeader && (
        <MessageSearchBar
          query={searchText}
          onQuery={setSearchText}
          total={search.results.length}
          index={resultIndex}
          scanning={search.scanning}
          pending={searchText !== debouncedQuery}
          onOlder={() => goToResult(Math.min(resultIndex + 1, search.results.length - 1))}
          onNewer={() => goToResult(Math.max(resultIndex - 1, 0))}
          onClose={closeSearch}
        />
      )}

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
            <AntdImage.PreviewGroup>
              {messages.map((message, index) => {
                const prev = messages[index - 1];
                const stamp = !prev || +new Date(message.createdAt) - +new Date(prev.createdAt) >= GAP_MS;
                const joined = !stamp && prev.senderId === message.senderId && +new Date(message.createdAt) - +new Date(prev.createdAt) < JOIN_MS;
                const isLast = index === messages.length - 1;
                // Dưới tin cuối của mình: avatar những người đã xem; chưa ai xem thì chữ Đã gửi / Đã nhận
                const readers =
                  message.id === lastMineId && !isGuestRoom
                    ? conversation.receipts
                        .filter((r) => (r.readId ?? 0) >= message.id)
                        .map((r) => ({ id: r.userId, ...(senderAvatars.get(r.userId) ?? { name: 'Người dùng' }) }))
                    : [];
                const receipt = message.id === lastMineId && readers.length === 0 ? receiptText(conversation, message.id) : null;
                return (
                  <div key={message.id}>
                    {stamp && <p className="my-3 text-center text-xs tabular-nums text-slate-500">{stampLabel(message.createdAt)}</p>}
                    <MessageBubble
                      message={message}
                      mine={message.senderId === meId}
                      meId={meId}
                      joined={joined}
                      animateIn={baseId !== null && message.id > baseId}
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
                      onReact={canSend && readable && !isGuestRoom && !message.call ? (emoji) => void react(message, emoji) : undefined}
                      onShowHistory={isGuestRoom ? undefined : () => setHistoryOf(message)}
                      apex={isGuestRoom ? undefined : apex.bubble}
                    />
                    {message.id === lastMineId && !isLast && receipt && <p className="mt-0.5 pr-1 text-right text-xs text-slate-500">{receipt}</p>}
                    <SeenAvatars people={readers} />
                  </div>
                );
              })}
            </AntdImage.PreviewGroup>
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
        onAttach={canSend && readable ? sendFile : undefined}
        onSendVoice={canSend && readable ? sendVoice : undefined}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        mentionables={
          conversation.kind === 'group'
            ? conversation.members.map((m) => ({ id: m.id, name: m.fullName || 'Người dùng', avatar: m.avatar ? getFileUrl(m.avatar) : undefined }))
            : undefined
        }
        searchProjects={canViewProjects && !isGuestRoom ? searchProjects : undefined}
        searchItems={!isGuestRoom && itemKinds.length > 0 ? { kinds: itemKinds, search: searchChatItems } : undefined}
        onNotice={setSendError}
      />
      <MessageHistoryDrawer conversation={conversation} message={historyOf} onClose={() => setHistoryOf(null)} />
      <ApexConsent {...apex.consent} />
      <AnimatePresence>
        {recalling && (
          <MessageConfirm title="Thu hồi tin nhắn" confirmLabel="Thu hồi" pending={recallPending} onClose={() => setRecalling(null)} onConfirm={runRecall}>
            Tin nhắn sẽ bị xóa khỏi cuộc trò chuyện của cả hai bên, kể cả các bản đã sửa và ảnh hoặc tệp đính kèm. Không hoàn tác được.
          </MessageConfirm>
        )}
      </AnimatePresence>
    </div>
  );
}
