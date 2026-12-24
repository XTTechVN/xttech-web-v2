'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react';
import { getChatUnread, getMyChatKeys } from '@/actions/chat';
import { Avatar } from '@/components';
import { useChatSocketEvents } from '@/components/chat-call';
import { useCan } from '@/hooks';
import { useAuthStore } from '@/stores';
import { loadConversations, restoreChatKey } from '@/utils/chat-decrypt';
import { avatarOf, KEYS_KEY, titleOf } from '@/utils/chat-conversation';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import { ChatUnlockPanel } from './chat-unlock-panel';
import { listTime } from '@/utils/chat-format';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';
import type { ChatConversationView } from '@/types';

const UNREAD_KEY = ['chat', 'unread'] as const;
// Đứng dưới ['chat', 'conversations'] nên mọi lần làm mới danh sách của trang /chat cũng làm mới danh sách này
const MENU_KEY = ['chat', 'conversations', 'menu'] as const;
const DESKTOP = '(min-width: 768px)';

const previewOf = (conv: ChatConversationView, meId: string) => {
  if (!conv.lastMessage) return 'Chưa có tin nhắn';
  const text = conv.preview ?? 'Không đọc được tin nhắn';
  // Câu trả lời của APEX đã có tiền tố "APEX: " dù do chính mình đăng
  return conv.lastMessage.senderId === meId && conv.lastMessage.apex?.role !== 'reply' ? `Bạn: ${text}` : text;
};

// Nút "Tin nhắn" trên thanh đầu, huy hiệu là tổng tin chưa đọc. Từ 768px mở danh sách cuộc trò chuyện ngay tại chỗ; điện thoại mở thẳng /chat.
// Số và danh sách cập nhật khi có tin/biên nhận mới qua socket chung.
interface Props {
  /** Có thì (desktop) bấm một cuộc trong hộp sẽ mở cửa sổ chat nhanh thay vì chuyển sang /chat */
  onOpenChat?: (conversation: ChatConversationView) => void;
  /** `nav`: nút icon kèm chữ trên thanh điều hướng dưới */
  variant?: 'header' | 'nav';
}

export function ChatButton({ onOpenChat, variant = 'header' }: Props) {
  const isNav = variant === 'nav';
  const { can, isReady } = useCan();
  const allowed = isReady && can('chat:read');
  const meId = useAuthStore((s) => s.user?.id) ?? '';
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Khóa chat đã lưu ở máy này được khôi phục trước khi quyết định hiện danh sách hay hỏi mã
  const [restored, setRestored] = useState(() => !!useChatKeysStore.getState().privateKey);
  const privateKey = useChatKeysStore((s) => s.privateKey);
  const storedPublicKey = useChatKeysStore((s) => s.publicKey);
  const ref = useRef<HTMLDivElement>(null);

  const { data: unread = 0 } = useQuery({ queryKey: UNREAD_KEY, queryFn: getChatUnread, enabled: allowed, staleTime: 30_000, refetchInterval: 120_000 });
  const keysQuery = useQuery({ queryKey: KEYS_KEY, queryFn: getMyChatKeys, staleTime: Infinity, enabled: allowed && open });
  const keys = keysQuery.data ?? null;
  const ready = restored && !!keys && !!privateKey && storedPublicKey === keys.publicKey;
  const { data: conversations, isLoading, isError, refetch } = useQuery({ queryKey: MENU_KEY, queryFn: () => loadConversations(meId), enabled: allowed && open && ready });

  useEffect(() => {
    if (!open || restored || !meId) return;
    let alive = true;
    void restoreChatKey(meId).then(() => alive && setRestored(true));
    return () => {
      alive = false;
    };
  }, [open, restored, meId]);

  // Mở khóa hoặc đặt mã xong: tải lại danh sách (đặt lại mã làm hộp khóa của các cuộc cũ trống)
  const onUnlocked = () => {
    queryClient.setQueryData(KEYS_KEY, undefined);
    void queryClient.invalidateQueries({ queryKey: KEYS_KEY });
    void queryClient.invalidateQueries({ queryKey: ['chat', 'conversations'] });
  };

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: UNREAD_KEY });
    if (open) void queryClient.invalidateQueries({ queryKey: MENU_KEY });
  };
  useChatSocketEvents((event) => (event.type === 'message' || event.type === 'receipt' || event.type === 'conversation') && refresh(), refresh);

  // Đóng khi bấm ra ngoài hoặc nhấn Esc (chọn một mục thì đóng ở onClick của liên kết)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!allowed) return null;
  const label = unread > 0 ? `Tin nhắn, ${unread} chưa đọc` : 'Tin nhắn';
  const onClick = () => (window.matchMedia(DESKTOP).matches ? setOpen((v) => !v) : router.push('/chat'));

  return (
    <div ref={ref} className={cn('relative flex-none', isNav && 'flex')}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Tin nhắn"
        onClick={onClick}
        className={cn(
          'relative flex cursor-pointer items-center justify-center transition',
          isNav ? 'group/item min-w-16 flex-col gap-1 text-slate-600 active:text-primary' : 'size-9 rounded-control text-slate-500 hover:bg-slate-100 hover:text-slate-900',
        )}
      >
        <span className={cn(isNav && 'dock-pop')}>
          <MessageCircle size={isNav ? 22 : 18} className={cn(isNav && 'group-active/item:fill-primary/20')} />
        </span>
        {isNav && <span className="text-xs font-medium">Tin nhắn</span>}
        {unread > 0 && (
          <span className={cn(isNav ? 'right-2.5 top-2' : 'right-0 top-0', 'absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums')}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div role="menu" aria-label="Tin nhắn" className="absolute right-0 top-full z-50 mt-2 hidden w-96 overflow-hidden rounded-block border border-slate-200 bg-white shadow-xl md:block">
          <p className="border-b border-slate-100 px-4 py-2.5 font-heading text-sm font-semibold text-slate-900">Tin nhắn</p>
          {!ready ? (
            keysQuery.isError ? (
              <p className="p-4 text-center text-sm text-slate-600">
                Không tải được dữ liệu.{' '}
                <button type="button" onClick={() => void keysQuery.refetch()} className="font-medium text-primary underline">
                  Thử lại
                </button>
              </p>
            ) : !restored || keysQuery.isLoading ? (
              <div className="space-y-3 p-4" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-control bg-slate-100" />)}</div>
            ) : (
              <ChatUnlockPanel userId={meId} keys={keys} canSetup={can('chat:create')} onDone={onUnlocked} />
            )
          ) : (
          <div className="max-h-96 overflow-y-auto">
            {isLoading && <div className="space-y-3 p-4" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-control bg-slate-100" />)}</div>}
            {isError && (
              <p className="p-4 text-center text-sm text-slate-600">
                Không tải được tin nhắn.{' '}
                <button type="button" onClick={() => void refetch()} className="font-medium text-primary underline">
                  Thử lại
                </button>
              </p>
            )}
            {conversations?.length === 0 && <p className="p-4 text-center text-sm text-slate-500">Chưa có cuộc trò chuyện nào.</p>}
            {conversations?.map((conv) => {
              const hasUnread = conv.unreadCount > 0;
              return (
                <Link
                  key={conv.id}
                  role="menuitem"
                  href={`/chat?c=${conv.id}`}
                  onClick={(e) => {
                    setOpen(false);
                    if (!onOpenChat || e.metaKey || e.ctrlKey || e.shiftKey) return; // giữ phím: mở tab mới như liên kết thường
                    e.preventDefault();
                    onOpenChat(conv);
                  }}
                  className={cn('flex items-center gap-3 px-4 py-2.5 transition hover:bg-slate-50', hasUnread && 'bg-slate-50')}
                >
                  <Avatar src={avatarOf(conv) ? getFileUrl(avatarOf(conv)!) : undefined} name={titleOf(conv)} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={cn('min-w-0 flex-1 truncate text-sm text-slate-900', hasUnread ? 'font-semibold' : 'font-medium')}>{titleOf(conv)}</span>
                      <span className={cn('flex-none text-xs tabular-nums', hasUnread ? 'font-medium text-primary' : 'text-slate-500')}>{listTime(conv.lastMessageAt)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cn('min-w-0 flex-1 truncate text-sm', hasUnread ? 'font-medium text-slate-900' : 'text-slate-600')}>{previewOf(conv, meId)}</span>
                      {hasUnread && (
                        <span className="flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold leading-none text-white tabular-nums">
                          {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
          )}
          <Link href="/chat" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-primary transition hover:bg-slate-50">
            Xem tất cả
          </Link>
        </div>
      )}
    </div>
  );
}
