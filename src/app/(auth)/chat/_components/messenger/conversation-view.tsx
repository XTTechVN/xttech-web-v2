'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, PanelRight } from 'lucide-react';
import { chatErrorCode, getChatAttachment, getChatMessages, markChatRead, sendChatMessage, uploadChatAttachment } from '@/actions/chat';
import { Avatar } from '@/components';
import { Button, IconAction, TabState } from '@/components-remake';
import { getFileUrl } from '@/utils/string';
import { encryptFile } from '@/utils/chat-crypto';
import { fileErrorText, fileMessageText, withFile } from '@/utils/chat-file';
import type { ChatConversationView, ChatMessageView } from '@/types';
import { applyMessage, clearUnread, messagesKey, type MessagePageView } from '../../_utils/chat-cache';
import { encryptForSend, toMessageView } from '../../_utils/chat-decrypt';
import { avatarOf, memberCountOf, titleOf } from '../../_utils/conversation-meta';
import { dayKey, dayLabel, endsRun, JOIN_MS } from '@/utils/chat-format';
import { Composer, MessageBubble } from '@/components/chat';

interface Props {
  conversation: ChatConversationView;
  meId: string;
  canSend: boolean;
  /** Người đang online (chấm xanh, dòng trạng thái ở đầu khung) */
  onlineIds: Set<string>;
  onBack: () => void;
  /** Chỉ dùng cho nhóm và phòng khách: bật/tắt cột thông tin */
  infoOpen?: boolean;
  onToggleInfo?: () => void;
}

const NEAR_BOTTOM_PX = 80;

export function ConversationView({ conversation, meId, canSend, onlineIds, onBack, infoOpen, onToggleInfo }: Props) {
  const queryClient = useQueryClient();
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const markedRef = useRef(0);
  const [seenId, setSeenId] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  const [sendError, setSendError] = useState('');
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  const isGroup = conversation.kind !== 'direct';
  const isGuestRoom = conversation.kind === 'guest';
  const senderNames = useMemo(
    () => new Map([...conversation.members.map((m) => [m.id, m.fullName || 'Người dùng'] as const), ...conversation.guests.map((g) => [`g:${g.id}`, g.displayName] as const)]),
    [conversation.members, conversation.guests],
  );
  const senderAvatars = useMemo(
    () =>
      new Map<string, { name: string; src?: string }>([
        ...conversation.members.map((m) => [m.id, { name: m.fullName || 'Người dùng', src: m.avatar ? getFileUrl(m.avatar) : undefined }] as const),
        ...(conversation.peer ? [[conversation.peer.id, { name: conversation.peer.fullName || 'Người dùng', src: conversation.peer.avatar ? getFileUrl(conversation.peer.avatar) : undefined }] as const] : []),
        ...conversation.guests.map((g) => [`g:${g.id}`, { name: g.displayName }] as const),
      ]),
    [conversation.members, conversation.peer, conversation.guests],
  );
  const readable = !!conversation.wrappedConvKey;
  const peerOnline = !isGroup && !!conversation.peer && onlineIds.has(conversation.peer.id);
  const onlineMembers = isGroup ? conversation.members.filter((m) => onlineIds.has(m.id)).length : 0;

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
  const messages = useMemo(() => (messagesQuery.data?.pages ?? []).flatMap((p) => p.items).slice().reverse(), [messagesQuery.data]);
  const lastId = messages[messages.length - 1]?.id ?? 0;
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

  // Đánh dấu đã đọc khi đang mở cuộc trò chuyện và có tin mới từ người kia
  useEffect(() => {
    if (!lastIncomingId || lastIncomingId <= markedRef.current) return;
    markedRef.current = lastIncomingId;
    clearUnread(queryClient, conversation.id);
    markChatRead(conversation.id, lastIncomingId).catch(() => {
      markedRef.current = 0;
    });
  }, [lastIncomingId, conversation.id, queryClient]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
    stickRef.current = nearBottom;
    setAtBottom(nearBottom);
    if (nearBottom) setSeenId(lastId);
  };

  const onSent = (message: ChatMessageView) => {
    setSendError('');
    stickRef.current = true;
    setAtBottom(true);
    applyMessage(queryClient, conversation, message, meId, true);
  };

  const send = useMutation({
    mutationFn: async (text: string): Promise<ChatMessageView> => {
      const payload = await encryptForSend(conversation, meId, text);
      const saved = await sendChatMessage(conversation.id, payload);
      return { ...saved, text };
    },
    onSuccess: onSent,
    onError: () => setSendError('Gửi lỗi, bấm Gửi để thử lại'),
  });

  // Tệp: mã hóa ở máy bằng khóa riêng của tệp -> tải bản mã lên -> gửi tin (đã mã hóa) chứa tên, loại và khóa của tệp
  const sendFile = async (file: File, { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal }) => {
    setSendError('');
    try {
      const { blob, key, iv } = await encryptFile(await file.arrayBuffer());
      signal.throwIfAborted();
      const uploaded = await uploadChatAttachment(conversation.id, blob, { onProgress, signal });
      const text = fileMessageText({ name: file.name.slice(0, 200), mime: file.type, size: file.size, key, iv });
      const saved = await sendChatMessage(conversation.id, { ...(await encryptForSend(conversation, meId, text)), attachmentId: uploaded.id });
      onSent(withFile(saved, text));
    } catch (error) {
      if (signal.aborted) return; // người dùng bấm hủy; tệp đã lên mà chưa gửi sẽ được job dọn
      setSendError(fileErrorText(chatErrorCode(error)));
      throw error;
    }
  };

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
      <header className="flex flex-none items-center gap-2 border-b border-slate-200 bg-white px-2 py-2 md:px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại danh sách"
          className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-100 md:hidden"
        >
          <ArrowLeft size={20} />
        </button>
        <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="md" status={peerOnline ? 'online' : undefined} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-slate-900">{name}</h2>
          {isGroup ? (
            <p className="truncate text-xs text-slate-500">
              {memberCountOf(conversation)} thành viên{isGuestRoom && ` · ${conversation.guests.length} khách`}
              {onlineMembers > 0 && ` · ${onlineMembers} đang hoạt động`}
            </p>
          ) : (
            peerOnline && <p className="truncate text-xs text-emerald-700">Đang hoạt động</p>
          )}
        </div>
        {isGroup && onToggleInfo && (
          <IconAction label={infoOpen ? 'Ẩn thông tin' : 'Xem thông tin'} aria-pressed={infoOpen} onClick={onToggleInfo}>
            <PanelRight size={20} />
          </IconAction>
        )}
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={listRef} onScroll={onScroll} className="h-full overflow-y-auto px-3 py-3 md:px-4">
          {!readable && (
            <p className="mb-3 rounded-control bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {isGroup
                ? 'Bạn đã đặt lại mã chat nên không đọc và không nhắn được trong nhóm này nữa.'
                : `Bạn đã đặt lại mã chat nên tin cũ không đọc được. Nhờ ${name} mở lại cuộc trò chuyện này từ phía họ để nhắn tiếp.`}
            </p>
          )}
          <TabState
            loading={messagesQuery.isLoading}
            error={messagesQuery.isError}
            onRetry={() => messagesQuery.refetch()}
            empty={messages.length === 0}
            emptyText={`Chưa có tin nhắn. Hãy gửi lời chào. Tin nhắn được mã hóa, chỉ ${isGuestRoom ? 'người trong phòng này' : isGroup ? 'thành viên trong nhóm' : 'hai bạn'} đọc được.`}
          >
            {messagesQuery.hasNextPage && (
              <div className="flex justify-center pb-2">
                <Button variant="ghost" loading={messagesQuery.isFetchingNextPage} onClick={() => messagesQuery.fetchNextPage()}>
                  Xem tin cũ hơn
                </Button>
              </div>
            )}
            {messages.map((message, index) => {
              const prev = messages[index - 1];
              const newDay = !prev || dayKey(prev.createdAt) !== dayKey(message.createdAt);
              const joined = !newDay && prev.senderId === message.senderId && +new Date(message.createdAt) - +new Date(prev.createdAt) < JOIN_MS;
              return (
                <div key={message.id}>
                  {newDay && <p className="my-3 text-center text-xs text-slate-500">{dayLabel(message.createdAt)}</p>}
                  <MessageBubble
                    message={message}
                    mine={message.senderId === meId}
                    joined={joined}
                    senderName={isGroup && message.senderId !== meId ? (senderNames.get(message.senderId) ?? (message.senderId.startsWith('g:') ? 'Khách đã thu hồi' : 'Người dùng')) : undefined}
                    senderTag={message.senderId.startsWith('g:') ? 'Khách' : undefined}
                    avatar={senderAvatars.get(message.senderId) ?? { name: message.senderId.startsWith('g:') ? 'Khách' : 'Người dùng' }}
                    showAvatar={endsRun(messages, index)}
                    loadAttachment={getChatAttachment}
                  />
                </div>
              );
            })}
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

      <Composer
        disabled={!canSend || !readable}
        disabledReason={!canSend ? 'Bạn chưa được phép nhắn tin.' : undefined}
        error={sendError}
        onSend={async (text) => {
          setSendError('');
          await send.mutateAsync(text);
        }}
        onAttach={canSend && readable ? sendFile : undefined}
      />
    </div>
  );
}
