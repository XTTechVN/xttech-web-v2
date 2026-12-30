'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Maximize2, Minus, Phone, Video, X } from 'lucide-react';
import { leaveChatGroup, markChatDelivered } from '@/actions/chat';
import { Avatar } from '@/components';
import { ConversationView, DirectInfoPanel, GroupInfoPanel, GuestRoomPanel } from '@/components/chat';
import { useChatCall, useChatSocketEvents } from '@/components/chat-call';
import { ConfirmDelete } from '@/components-remake';
import { useCan } from '@/hooks';
import { useChatPins } from '@/hooks/use-chat-pins';
import { useChatPresence } from '@/hooks/use-chat-presence';
import { useAuthStore, useMeStore } from '@/stores';
import { applyMessage, mergeReceipt, replaceMessage } from '@/utils/chat-cache';
import { avatarOf, titleOf } from '@/utils/chat-conversation';
import { toMessageView } from '@/utils/chat-decrypt';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';

interface Props {
  conversation: ChatConversationView;
  minimized: boolean;
  /** Thứ tự (0 = sát phải nhất) trong các cửa sổ đang mở, quyết định vị trí ngang */
  slot: number;
  /** Thứ tự (0 = dưới cùng) trong các biểu tượng thu gọn, quyết định vị trí dọc */
  bubbleSlot: number;
  /** Có biểu tượng thu gọn: cửa sổ nhường cột bên phải cho chúng */
  hasBubbles: boolean;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
}

const WINDOW_W = 360;
const GAP = 12;
const EDGE = 16;
const BUBBLE = 48;
const CLOSE_MS = 180;
/** Bề ngang một cột biểu tượng thu gọn, tính cả khoảng cách tới cửa sổ */
export const BUBBLE_COLUMN = BUBBLE + GAP;
export const WINDOW_STEP = WINDOW_W + GAP;
export const DOCK_EDGE = EDGE;

const NOOP = () => undefined;
// Tất cả bắt đầu bằng ['chat', 'conversations'] / ['chat', 'unread'] để làm mới số chưa đọc và danh sách ở header
const REFRESH_KEYS = [['chat', 'unread'], ['chat', 'conversations']] as const;

/**
 * Cửa sổ chat nhanh ở góc dưới phải (chỉ desktop, từ 768px), mở từ danh sách tin nhắn trên thanh đầu. Dùng lại đúng khung hội thoại của /chat
 * (ảnh, tệp, tin thoại, lệnh /duan, @tag, sửa, thu hồi, trả lời, cảm xúc). Bấm avatar ở đầu cửa sổ để xem thông tin cuộc trò chuyện.
 * Quản lý nhóm (đổi tên, thêm/bớt người, xóa) và phòng khách làm ở /chat.
 */
export function MiniChatWindow({ conversation, minimized, slot, bubbleSlot, hasBubbles, onMinimize, onRestore, onClose }: Props) {
  const queryClient = useQueryClient();
  const { can } = useCan();
  const meId = useAuthStore((s) => s.user?.id) ?? '';
  const meUser = useMeStore((s) => s.me?.user);
  const onlineIds = useChatPresence();
  const { pins, toggle: togglePin } = useChatPins(meId);
  const { call, canCall, start } = useChatCall();
  // Vào: nhỏ + mờ rồi nở ra ở khung hình kế tiếp. Ra: thu nhỏ rồi mới gỡ khỏi trang
  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState(false);
  const [info, setInfo] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leavePending, setLeavePending] = useState(false);
  const [leaveError, setLeaveError] = useState('');
  const [receipts, setReceipts] = useState(conversation.receipts);
  const [unreadWhileMin, setUnreadWhileMin] = useState(false);
  const live = useMemo(() => ({ ...conversation, receipts }), [conversation, receipts]);
  const name = titleOf(conversation);
  const avatar = avatarOf(conversation);
  const isGroup = conversation.kind === 'group';
  const isGuestRoom = conversation.kind === 'guest';
  const peer = conversation.peer;
  const peerOnline = !isGroup && !isGuestRoom && !!peer && onlineIds.has(peer.id);
  const onlineMembers = isGroup ? conversation.members.filter((m) => onlineIds.has(m.id)).length : 0;
  // Dòng trạng thái dưới tên: cuộc 1-1 đang online, hoặc số thành viên của nhóm / phòng khách
  const status = peerOnline
    ? 'Đang hoạt động'
    : isGroup || isGuestRoom
      ? `${conversation.members.length + 1} thành viên${onlineMembers > 0 ? ` · ${onlineMembers} đang hoạt động` : ''}`
      : null;
  // Gọi chỉ trong cuộc 1-1 đã có khóa, khi có quyền gọi và chưa ở trong cuộc gọi khác
  const callPeer =
    canCall && !call && conversation.kind === 'direct' && conversation.wrappedConvKey && peer
      ? { id: peer.id, name: peer.fullName || 'Người dùng', avatar: peer.avatar ?? undefined }
      : null;

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const close = () => {
    setClosing(true);
    window.setTimeout(onClose, CLOSE_MS);
  };
  const refreshHeader = () => REFRESH_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: key }));

  // Tin, biên nhận và thay đổi trong cuộc này qua socket chung (khung hội thoại đọc từ bộ nhớ đệm nên phải cập nhật ở đây)
  useChatSocketEvents(
    (event) => {
      if (event.type === 'receipt' && event.conversationId === conversation.id) {
        setReceipts((list) => mergeReceipt(list, event));
        return;
      }
      if ((event.type !== 'message' && event.type !== 'message_update') || event.conversationId !== conversation.id) return;
      void toMessageView(conversation, event.message).then((view) => {
        if (event.type === 'message_update') return replaceMessage(queryClient, conversation, view);
        applyMessage(queryClient, conversation, view, meId, !minimized);
        if (event.message.senderId !== meId) {
          void markChatDelivered(conversation.id).catch(() => undefined);
          if (minimized) setUnreadWhileMin(true);
        }
      });
    },
    () => void queryClient.invalidateQueries({ queryKey: ['chat', 'messages', conversation.id] }),
  );

  const restore = () => {
    setUnreadWhileMin(false);
    onRestore();
  };
  const toggle = minimized ? restore : onMinimize;
  const open = shown && !minimized && !closing;
  const bubbleOpen = shown && minimized && !closing;
  const fullHref = `/chat?c=${conversation.id}`;
  // Nút nhỏ sát nhau như Messenger: 28px, không đệm thừa
  const headBtn = '-mx-0.5 inline-flex size-7 flex-none items-center justify-center rounded-full text-primary transition hover:bg-primary/10';

  const runLeave = async () => {
    setLeavePending(true);
    setLeaveError('');
    try {
      await leaveChatGroup(conversation.id);
      setLeaving(false);
      refreshHeader();
      close();
    } catch {
      setLeaveError('Không thực hiện được. Thử lại sau.');
    } finally {
      setLeavePending(false);
    }
  };

  const infoBody = isGuestRoom ? (
    <GuestRoomPanel conversation={live} meId={meId} me={meUser} onLeave={() => setLeaving(true)} pinned={pins.includes(conversation.id)} onTogglePin={() => togglePin(conversation.id)} />
  ) : isGroup ? (
    <GroupInfoPanel conversation={live} meId={meId} me={meUser} onLeave={() => setLeaving(true)} pinned={pins.includes(conversation.id)} onTogglePin={() => togglePin(conversation.id)} />
  ) : (
    <DirectInfoPanel
      conversation={live}
      online={peerOnline}
      pinned={pins.includes(conversation.id)}
      onTogglePin={() => togglePin(conversation.id)}
      onCall={callPeer ? (video) => void start(conversation.id, video, callPeer) : undefined}
    />
  );

  return (
    <>
      <section
        aria-label={`Chat nhanh với ${name}`}
        style={{ right: EDGE + (hasBubbles ? BUBBLE_COLUMN : 0) + slot * WINDOW_STEP }}
        aria-hidden={minimized || undefined}
        inert={minimized || undefined}
        className={cn(
          'fixed bottom-4 z-40 hidden h-[560px] max-h-[calc(100vh-6rem)] w-[360px] origin-bottom-right flex-col overflow-hidden rounded-block border border-slate-300 bg-white font-body shadow-[0_10px_40px_-4px_rgba(15,23,42,0.35),0_2px_8px_rgba(15,23,42,0.15)] transition-[right,transform,opacity] duration-200 ease-out motion-reduce:transition-none md:flex',
          open ? 'scale-100 opacity-100' : 'pointer-events-none scale-50 opacity-0',
        )}
      >
        <header className="flex flex-none items-center gap-2 border-b border-slate-200 bg-white px-2 py-1.5">
          <button
            type="button"
            onClick={() => setInfo((v) => !v)}
            aria-label={info ? 'Quay lại cuộc trò chuyện' : 'Xem thông tin cuộc trò chuyện'}
            aria-pressed={info}
            title={info ? 'Quay lại cuộc trò chuyện' : 'Xem thông tin'}
            className="flex-none rounded-full transition hover:opacity-80"
          >
            <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="sm" shape="circle" status={peerOnline ? 'online' : undefined} />
          </button>
          <button type="button" onClick={toggle} aria-expanded={!minimized} className="min-w-0 flex-1 text-left leading-tight">
            <span className="block truncate font-heading text-sm font-semibold text-slate-900">{name}</span>
            {status && <span className={cn('block truncate text-xs', peerOnline ? 'text-emerald-700' : 'text-slate-500')}>{status}</span>}
          </button>
          {callPeer && (
            <>
              <button type="button" onClick={() => void start(conversation.id, false, callPeer)} aria-label="Gọi thoại" title="Gọi thoại" className={headBtn}>
                <Phone size={16} />
              </button>
              <button type="button" onClick={() => void start(conversation.id, true, callPeer)} aria-label="Gọi video" title="Gọi video" className={headBtn}>
                <Video size={17} />
              </button>
            </>
          )}
          <Link href={fullHref} aria-label="Mở rộng trong Tin nhắn" title="Mở rộng trong Tin nhắn" onClick={close} className={headBtn}>
            <Maximize2 size={14} />
          </Link>
          <button type="button" onClick={toggle} aria-label={minimized ? 'Mở lại' : 'Thu nhỏ'} title={minimized ? 'Mở lại' : 'Thu nhỏ'} className={headBtn}>
            <Minus size={16} />
          </button>
          <button type="button" onClick={close} aria-label="Đóng" title="Đóng" className={headBtn}>
            <X size={16} />
          </button>
        </header>
        {/* Thu nhỏ thì gỡ khung hội thoại (tin mới vẫn vào bộ nhớ đệm); mở lại sẽ tải và cuộn xuống đáy */}
        {!minimized && (
          <div className="relative min-h-0 flex-1">
            <ConversationView
              conversation={live}
              meId={meId}
              canSend={can('chat:create')}
              canViewProjects={can('project:read')}
              onlineIds={onlineIds}
              onBack={NOOP}
              hideHeader
              roundAvatars
              onMarkedRead={refreshHeader}
            />
            {info && (
              <div data-info-host className="absolute inset-0 z-10 flex flex-col bg-white">
                <button type="button" onClick={() => setInfo(false)} className="flex flex-none items-center gap-2 border-b border-slate-100 px-3 py-2 text-sm font-medium text-primary">
                  <ArrowLeft size={16} aria-hidden /> Quay lại cuộc trò chuyện
                </button>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  {infoBody}
                  {(isGroup || isGuestRoom) && (
                    <p className="px-4 pb-4 text-center text-xs text-slate-500">
                      Đổi tên, thêm/bớt thành viên và quản lý phòng khách làm trong{' '}
                      <Link href={fullHref} onClick={close} className="font-medium text-primary underline">
                        Tin nhắn
                      </Link>
                      .
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        <ConfirmDelete
          isOpen={leaving}
          title={isGuestRoom ? 'Rời phòng' : 'Rời nhóm'}
          pending={leavePending}
          confirmLabel={isGuestRoom ? 'Rời phòng' : 'Rời nhóm'}
          warning=""
          onClose={() => {
            setLeaving(false);
            setLeaveError('');
          }}
          onConfirm={runLeave}
        >
          Bạn sẽ rời <strong>{name}</strong> và không đọc hay nhắn được trong {isGuestRoom ? 'phòng' : 'nhóm'} nữa.
          {leaveError && <span role="alert" className="mt-2 block text-red-600">{leaveError}</span>}
        </ConfirmDelete>
      </section>
      <button
        type="button"
        onClick={restore}
        style={{ bottom: EDGE + bubbleSlot * (BUBBLE + GAP) }}
        aria-label={`Mở lại chat với ${name}${unreadWhileMin ? ' (có tin mới)' : ''}`}
        title={name}
        tabIndex={bubbleOpen ? 0 : -1}
        className={cn(
          'fixed right-4 z-40 hidden size-12 origin-bottom-right rounded-full shadow-[0_6px_20px_rgba(15,23,42,0.35)] ring-2 ring-white transition-[bottom,transform,opacity] duration-200 ease-out motion-reduce:transition-none md:block',
          bubbleOpen ? 'scale-100 opacity-100 hover:scale-105' : 'pointer-events-none scale-50 opacity-0',
        )}
      >
        <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="md" className="size-12" />
        {unreadWhileMin && <span aria-hidden className="absolute right-0 top-0 size-3 rounded-full bg-red-500 ring-2 ring-white" />}
      </button>
    </>
  );
}
