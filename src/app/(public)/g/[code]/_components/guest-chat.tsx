'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Lock } from 'lucide-react';
import { Composer, MessageBubble } from '@/components/chat';
import { Button } from '@/components-remake';
import { endsRun, GAP_MS, JOIN_MS, stampLabel } from '@/utils/chat-format';
import { getFileUrl } from '@/utils/string';
import type { GuestRoom } from '../_hooks/use-guest-room';

export function GuestChat({ room }: { room: GuestRoom }) {
  const { info, messages, people, hasMore, loadError, loadOlder, send, loadAttachment } = room;
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const lastId = messages[messages.length - 1]?.id ?? 0;
  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const meSender = info ? `g:${info.guestId}` : '';

  useLayoutEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  // Ảnh giải mã xong mới có chiều cao thật: đang ở đáy thì giữ ở đáy
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const onLoad = () => {
      if (stickRef.current) el.scrollTop = el.scrollHeight;
    };
    el.addEventListener('load', onLoad, true);
    return () => el.removeEventListener('load', onLoad, true);
  }, [info]);

  if (!info) return null;
  return (
    <div className="bg-slate-100 md:p-6">
      <div className="mx-auto flex h-dvh max-w-3xl flex-col bg-slate-50 md:h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-block md:border md:border-slate-200">
        <header className="flex flex-none items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-6 md:py-4">
          <span
            aria-hidden
            className="hidden size-10 flex-none items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary md:flex"
          >
            {(info.roomName || 'P').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-slate-900 md:text-lg">{info.roomName || 'Phòng chat'}</h1>
            <p className="flex items-center gap-1 truncate text-xs text-slate-500 md:text-sm">
              <Lock size={12} aria-hidden className="flex-none" />{' '}
              <span className="truncate">Mã hóa đầu-cuối · Bạn tham gia với tên {info.displayName}</span>
            </p>
          </div>
        </header>
        <div
          ref={listRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="min-h-0 flex-1 overflow-y-auto px-3 py-3 md:px-6 md:py-5">
          {loadError && (
            <p role="alert" className="mb-2 text-center text-sm text-red-600">
              Không tải được tin nhắn.{' '}
              <button type="button" className="underline" onClick={() => loadOlder()}>
                Thử lại
              </button>
            </p>
          )}
          {hasMore && (
            <div className="flex justify-center pb-2">
              <Button variant="ghost" onClick={() => loadOlder(messages[0]?.id)}>
                Xem tin cũ hơn
              </Button>
            </div>
          )}
          {messages.length === 0 && !loadError && <p className="py-8 text-center text-sm text-slate-500">Chưa có tin nhắn. Hãy gửi lời chào.</p>}
          {messages.map((message, index) => {
            const prev = messages[index - 1];
            const stamp = !prev || +new Date(message.createdAt) - +new Date(prev.createdAt) >= GAP_MS;
            const joined = !stamp && prev.senderId === message.senderId && +new Date(message.createdAt) - +new Date(prev.createdAt) < JOIN_MS;
            const mine = message.senderId === meSender;
            const otherGuest = !mine && message.senderId.startsWith('g:');
            const person = peopleById.get(message.senderId);
            return (
              <div key={message.id}>
                {stamp && <p className="my-3 text-center text-xs tabular-nums text-slate-500">{stampLabel(message.createdAt)}</p>}
                <MessageBubble
                  message={message}
                  mine={mine}
                  joined={joined}
                  senderName={mine ? undefined : (person?.name ?? (otherGuest ? 'Khách' : 'Nhân viên'))}
                  senderTag={otherGuest ? 'Khách' : undefined}
                  avatar={{ name: person?.name ?? (otherGuest ? 'Khách' : 'Nhân viên'), src: person?.avatar ? getFileUrl(person.avatar) : undefined }}
                  showAvatar={endsRun(messages, index)}
                  showTime={index === messages.length - 1}
                  loadAttachment={loadAttachment}
                />
              </div>
            );
          })}
        </div>
        <Composer onSend={send} />
      </div>
    </div>
  );
}
