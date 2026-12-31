'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Copy, CornerUpLeft, Info, Lock, Pencil, Phone, Undo2, Video } from 'lucide-react';
import { Composer, MessageBubble } from '@/components/chat';
import { GroupCallBanner } from '@/components/chat-call/group/group-call-banner';
import { GroupCallScreen } from '@/components/chat-call/group/group-call-screen';
import { MessageConfirm } from '@/components/chat/message-confirm';
import { MessageHistoryDrawer } from '@/components/chat/message-history-drawer';
import { SeenAvatars } from '@/components/chat/seen-avatars';
import { TypingIndicator } from '@/components/chat/typing-indicator';
import { Button } from '@/components-remake';
import type { useInstallApp } from '@/components/profile/use-install-app';
import { endsRun, GAP_MS, JOIN_MS, stampLabel } from '@/utils/chat-format';
import { getFileUrl } from '@/utils/string';
import { chatErrorCode } from '@/actions/chat';
import { replyRefOf } from '@/utils/chat-rich';
import { fileErrorText } from '@/utils/chat-file';
import { copyText } from '@/utils/copy-text';
import { showSuccessToast } from '@/utils/error';
import type { ChatMessageView, ChatReplyRef } from '@/types';
import { GuestInfoDrawer } from './guest-info-drawer';
import { GuestInstallBanner } from './guest-install-banner';
import { useGuestCall } from '../_hooks/use-guest-call';
import { GUEST_FILE_MAX_BYTES, type GuestRoom } from '../_hooks/use-guest-room';

const EDIT_WINDOW_MS = 15 * 60_000;
const HEADER_BUTTON = 'inline-flex size-11 flex-none items-center justify-center rounded-control text-primary active:bg-slate-100 md:size-10 md:hover:bg-slate-100';

interface Props {
  code: string;
  room: GuestRoom;
  app: ReturnType<typeof useInstallApp>;
}

export function GuestChat({ code, room, app }: Props) {
  const { info, messages, people, hasMore, loadError, loadOlder, send, loadAttachment } = room;
  const call = useGuestCall(room);
  const listRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const lastId = messages[messages.length - 1]?.id ?? 0;
  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const meSender = info ? `g:${info.guestId}` : '';
  const [replyTo, setReplyTo] = useState<ChatReplyRef | null>(null);
  const [editing, setEditing] = useState<ChatMessageView | null>(null);
  const [recalling, setRecalling] = useState<ChatMessageView | null>(null);
  const [recallPending, setRecallPending] = useState(false);
  const [historyOf, setHistoryOf] = useState<ChatMessageView | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [infoOpen, setInfoOpen] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const personOf = (id: string) => {
    const person = peopleById.get(id);
    return {
      id,
      name: person?.name ?? (id.startsWith('g:') ? 'Khách' : 'Nhân viên'),
      src: person?.avatar ? getFileUrl(person.avatar) : undefined,
    };
  };
  const lastMineId = [...messages].reverse().find((m) => m.senderId === meSender && !m.recalledAt)?.id ?? 0;

  const actionsFor = (message: ChatMessageView) => {
    if (message.recalledAt || message.text === null) return undefined;
    const mine = message.senderId === meSender;
    const reply = {
      label: 'Trả lời',
      icon: <CornerUpLeft size={16} />,
      onClick: () => {
        setEditing(null);
        setReplyTo(replyRefOf(message, mine ? 'Bạn' : personOf(message.senderId).name));
      },
    };
    const copy = message.file
      ? []
      : [
          {
            label: 'Sao chép',
            icon: <Copy size={16} />,
            onClick: () => void copyText(message.text ?? '').then((ok) => (ok ? showSuccessToast('Đã sao chép tin nhắn') : setError('Không sao chép được.'))),
          },
        ];
    if (!mine) return [reply, ...copy];
    const editable = !message.file && !message.attachmentId && now - +new Date(message.createdAt) <= EDIT_WINDOW_MS;
    return [
      reply,
      ...copy,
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

  const jumpTo = (messageId: number) => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`);
    if (!el) return setError('Tin gốc ở phần cũ hơn, bấm "Xem tin cũ hơn".');
    stickRef.current = false;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.removeAttribute('data-flash');
    void el.offsetWidth;
    el.setAttribute('data-flash', '');
    el.addEventListener('animationend', () => el.removeAttribute('data-flash'), { once: true });
  };

  const runRecall = async () => {
    if (!recalling) return;
    setRecallPending(true);
    try {
      await room.recall(recalling.id);
      if (editing?.id === recalling.id) setEditing(null);
    } catch {
      setError('Không thu hồi được, thử lại sau.');
    } finally {
      setRecalling(null);
      setRecallPending(false);
    }
  };

  const withFileError = async (task: () => Promise<void>) => {
    setError('');
    try {
      await task();
      setReplyTo(null);
    } catch (e) {
      const code = chatErrorCode(e);
      setError(code === 'FILE_TOO_LARGE' ? 'Tệp quá lớn, tối đa 25MB.' : fileErrorText(code));
      throw e;
    }
  };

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
    <div className="bg-slate-100 md:p-3">
      <div className="flex h-dvh flex-col bg-slate-50 md:h-[calc(100dvh-1.5rem)] md:overflow-hidden md:rounded-block md:border md:border-slate-200">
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
          <div className="ml-auto flex flex-none">
            {room.canCall && !call.session && (
              <>
                <button type="button" onClick={() => void call.join(false)} aria-label="Gọi thoại" className={HEADER_BUTTON}>
                  <Phone size={20} aria-hidden />
                </button>
                <button type="button" onClick={() => void call.join(true)} aria-label="Gọi video" className={HEADER_BUTTON}>
                  <Video size={20} aria-hidden />
                </button>
              </>
            )}
            <button type="button" onClick={() => setInfoOpen(true)} aria-label="Thông tin phòng" className={HEADER_BUTTON}>
              <Info size={20} aria-hidden />
            </button>
          </div>
        </header>
        {room.groupCall && !call.session && <GroupCallBanner call={room.groupCall} onJoin={() => void call.join()} />}
        {call.error && (
          <div role="alert" className="flex flex-none items-center gap-2 bg-red-600 px-4 py-2 text-sm text-white">
            <span className="min-w-0 flex-1">{call.error}</span>
            <button type="button" onClick={() => call.setError('')} className="min-h-11 flex-none font-medium underline">
              Đóng
            </button>
          </div>
        )}
        {call.session && <GroupCallScreen guest session={call.session} onLeave={call.leave} onError={call.setError} />}
        <GuestInstallBanner code={code} app={app} />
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
            const person = personOf(message.senderId);
            const readers = message.id === lastMineId ? room.receipts.filter((r) => (r.readId ?? 0) >= message.id).map((r) => personOf(r.userId)) : [];
            return (
              <div key={message.id}>
                {stamp && <p className="my-3 text-center text-xs tabular-nums text-slate-500">{stampLabel(message.createdAt)}</p>}
                <MessageBubble
                  message={message}
                  mine={mine}
                  joined={joined}
                  meId={meSender}
                  senderName={mine ? undefined : person.name}
                  senderTag={otherGuest ? 'Khách' : undefined}
                  avatar={{ name: person.name, src: person.src }}
                  showAvatar={endsRun(messages, index)}
                  showTime={index === messages.length - 1}
                  timeNote={mine && message.id === lastMineId && index === messages.length - 1 && readers.length === 0 ? 'Đã gửi' : undefined}
                  loadAttachment={loadAttachment}
                  actions={actionsFor(message)}
                  onJumpTo={jumpTo}
                  onReact={(emoji) => void room.react(message, emoji).catch(() => setError('Không thả được cảm xúc, thử lại sau.'))}
                  onShowHistory={() => setHistoryOf(message)}
                />
                <SeenAvatars people={readers} />
              </div>
            );
          })}
        </div>
        <TypingIndicator people={room.typingIds.filter((id) => id !== meSender).map(personOf)} />
        <Composer
          key={editing?.id ?? 'new'}
          onTyping={editing ? undefined : room.notifyTyping}
          error={error}
          editing={
            editing
              ? {
                  initialText: editing.text ?? '',
                  mentions: editing.mentions,
                  onSave: (text, mentions) =>
                    room.edit(editing, text, mentions).catch((e) => {
                      setError(chatErrorCode(e) === 'EDIT_WINDOW_PASSED' ? 'Đã quá 15 phút, không sửa được nữa.' : 'Sửa lỗi, bấm Lưu để thử lại.');
                      throw e;
                    }),
                  onCancel: () => setEditing(null),
                }
              : undefined
          }
          onSend={async (text, rich) => {
            setError('');
            try {
              await send(text, { ...rich, reply: replyTo ?? undefined });
              setReplyTo(null);
              stickRef.current = true;
            } catch (e) {
              setError('Gửi lỗi, bấm Gửi để thử lại');
              throw e;
            }
          }}
          onAttach={(file, options) => withFileError(() => room.sendFile(file, options, undefined, replyTo ?? undefined))}
          onSendVoice={(voice) => withFileError(() => room.sendVoice(voice, replyTo ?? undefined))}
          maxFileBytes={GUEST_FILE_MAX_BYTES}
          onNotice={setError}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          mentionables={people.filter((p) => p.id !== meSender).map((p) => ({ id: p.id, name: p.name, avatar: p.avatar ? getFileUrl(p.avatar) : undefined }))}
        />
      </div>
      <GuestInfoDrawer room={room} isOpen={infoOpen} onClose={() => setInfoOpen(false)} />
      <MessageHistoryDrawer message={historyOf} load={room.loadEdits} onClose={() => setHistoryOf(null)} />
      <AnimatePresence>
        {recalling && (
          <MessageConfirm title="Thu hồi tin nhắn" confirmLabel="Thu hồi" pending={recallPending} onClose={() => setRecalling(null)} onConfirm={runRecall}>
            Tin nhắn sẽ bị xóa khỏi phòng với mọi người, kể cả các bản đã sửa và ảnh hoặc tệp đính kèm. Không hoàn tác được.
          </MessageConfirm>
        )}
      </AnimatePresence>
    </div>
  );
}
