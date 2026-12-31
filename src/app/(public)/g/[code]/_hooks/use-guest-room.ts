'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BASE_WS_URL } from '@/config';
import {
  getGuestInvite,
  getGuestMessages,
  getGuestPeople,
  getGuestAttachment,
  getGuestMessageEdits,
  getGuestReceipts,
  markGuestRead,
  reactGuestMessage,
  recallGuestMessage,
  sendGuestTyping,
  updateGuestMessage,
  uploadGuestAttachment,
  getGuestRoom,
  getGuestGroupCall,
  guestErrorStatus,
  sendGuestMessage,
  sendGuestOtp,
  verifyGuestOtp,
} from '@/actions/chat/guest';
import { decryptText, encryptFile, encryptText, unwrapRoomKeyWithLink } from '@/utils/chat-crypto';
import { RECALLED_TEXT } from '@/utils/chat-decrypt';
import { fileMessageText, isVideoMime, withFile } from '@/utils/chat-file';
import { mergeReceipt } from '@/utils/chat-cache';
import { parseRich, richMessageText, withRich } from '@/utils/chat-rich';
import { videoMeta } from '@/utils/chat-video';
import { voicePeaks } from '@/utils/chat-voice';
import type { VoiceResult } from '@/components/chat/voice-recorder';
import { clearGuestRecord, loadGuestRecord, saveGuestRecord, type GuestRecord } from '@/utils/chat-guest-storage';
import type { ChatMention, ChatMessage, ChatMessageView, ChatReceipt, ChatReplyRef, GuestInviteView, GuestPerson, ChatSocketEvent, ChatGroupCallState } from '@/types';

const PING_MS = 25_000;
const CALL_POLL_MS = 15_000;
const MAX_BACKOFF_MS = 30_000;
const TYPING_TTL_MS = 5000;
/** Khớp trần máy chủ cho tệp của khách (25MB tính trên bản mã) */
export const GUEST_FILE_MAX_BYTES = 25 * 1024 * 1024 - 16;

type Phase = { state: 'loading' } | { state: 'invalid' } | { state: 'verify'; invite: GuestInviteView } | { state: 'chat'; record: GuestRecord };

const decrypt = (record: GuestRecord, message: ChatMessage, nonce: string, ciphertext: string) =>
  decryptText(record.roomKey, nonce, ciphertext, { conversationId: message.conversationId, senderId: message.senderId, keyVersion: message.keyVersion });

const toView = async (record: GuestRecord, message: ChatMessage): Promise<ChatMessageView> => {
  if (message.recalledAt) return { ...message, text: RECALLED_TEXT };
  if (message.keyVersion !== record.info.keyVersion) return { ...message, text: null };
  return withRich(withFile(message, await decrypt(record, message, message.nonce, message.ciphertext)));
};

const merge = (list: ChatMessageView[], incoming: ChatMessageView[]) => {
  const byId = new Map(list.map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort((a, b) => a.id - b.id);
};

/** Phiên của khách: đọc link (mã mời + bí mật sau #), OTP, khóa phòng ở máy, tin nhắn và WebSocket */
export function useGuestRoom(code: string) {
  const [phase, setPhase] = useState<Phase>({ state: 'loading' });
  const [hasSecret, setHasSecret] = useState(false);
  const [messages, setMessages] = useState<ChatMessageView[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [people, setPeople] = useState<GuestPerson[]>([]);
  const [receipts, setReceipts] = useState<ChatReceipt[]>([]);
  const [typers, setTypers] = useState<Record<string, number>>({});
  const typingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const lastTypingSent = useRef(0);
  const secretRef = useRef('');
  const [groupCall, setGroupCall] = useState<ChatGroupCallState['call']>(null);
  const [canCall, setCanCall] = useState(false);
  const record = phase.state === 'chat' ? phase.record : null;

  // Vào trang: dùng phiên đã lưu nếu còn hiệu lực, không thì chuyển sang bước OTP
  useEffect(() => {
    secretRef.current = window.location.hash.slice(1);
    let cancelled = false;
    (async () => {
      const saved = await loadGuestRecord(code);
      if (saved) {
        try {
          await getGuestRoom(saved.sessionToken);
          if (!cancelled) setPhase({ state: 'chat', record: saved });
          return;
        } catch (error) {
          if (guestErrorStatus(error) === 401) await clearGuestRecord(code);
        }
      }
      try {
        const invite = await getGuestInvite(code);
        if (!cancelled) {
          setHasSecret(secretRef.current.length > 0);
          setPhase({ state: 'verify', invite });
        }
      } catch {
        if (!cancelled) setPhase({ state: 'invalid' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const verify = useCallback(
    async (otp: string) => {
      const secret = secretRef.current;
      if (!secret) throw new Error('NO_SECRET');
      const verified = await verifyGuestOtp(code, otp);
      const roomKey = await unwrapRoomKeyWithLink(verified.wrappedConvKey, secret);
      const { sessionToken, ...info } = verified;
      const next: GuestRecord = { sessionToken, roomKey, info };
      await saveGuestRecord(code, next);
      window.history.replaceState(null, '', window.location.pathname); // bỏ bí mật khỏi thanh địa chỉ
      setPhase({ state: 'chat', record: next });
    },
    [code],
  );

  const loadOlder = useCallback(
    async (before?: number) => {
      if (!record) return;
      try {
        const page = await getGuestMessages(record.sessionToken, before);
        const views = await Promise.all(page.items.map((m) => toView(record, m)));
        setMessages((list) => merge(list, views));
        setHasMore(page.hasMore);
        setLoadError(false);
      } catch (error) {
        if (guestErrorStatus(error) === 401) {
          await clearGuestRecord(code);
          setPhase({ state: 'invalid' });
        } else {
          setLoadError(true);
        }
      }
    },
    [record, code],
  );

  const loadPeople = useCallback(async () => {
    if (!record) return;
    try {
      setPeople(await getGuestPeople(record.sessionToken));
    } catch {
      // không tải được: tin vẫn hiện, người gửi hiện tên chung
    }
  }, [record]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPeople();
  }, [loadPeople]);

  // Có người gửi chưa biết (nhân viên mới được thêm, khách mới vào): tải lại danh sách
  const peopleIds = useMemo(() => new Set(people.map((p) => p.id)), [people]);
  const unknownSender = people.length > 0 && messages.some((m) => m.senderId !== `g:${record?.info.guestId}` && !peopleIds.has(m.senderId));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (unknownSender) void loadPeople();
  }, [unknownSender, loadPeople]);

  useEffect(() => {
    // tải trang tin mới nhất khi vào phòng
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOlder();
  }, [loadOlder]);

  const loadReceipts = useCallback(async () => {
    if (!record) return;
    try {
      setReceipts(await getGuestReceipts(record.sessionToken));
    } catch {
      // không tải được: chỉ thiếu dòng "Đã xem"
    }
  }, [record]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadReceipts();
  }, [loadReceipts]);

  const loadGroupCall = useCallback(async () => {
    if (!record) return;
    try {
      const { enabled, call } = await getGuestGroupCall(record.sessionToken);
      setCanCall(enabled);
      setGroupCall(call);
    } catch (error) {
      // bị thu hồi thì bỏ thanh "Tham gia"; lỗi mạng thì lần sau hỏi lại
      if (guestErrorStatus(error) !== 401) return;
      setCanCall(false);
      setGroupCall(null);
    }
  }, [record]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadGroupCall();
  }, [loadGroupCall]);

  // Đang có cuộc: hỏi lại để cập nhật số người, và phòng khi không ai báo cuộc đã kết thúc
  useEffect(() => {
    if (!groupCall) return;
    const id = setInterval(() => void loadGroupCall(), CALL_POLL_MS);
    return () => clearInterval(id);
  }, [groupCall, loadGroupCall]);

  const stopTyping = useCallback((id: string) => {
    clearTimeout(typingTimers.current.get(id));
    setTypers((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
  }, []);

  useEffect(() => {
    const timers = typingTimers.current;
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  // Đang xem phòng (tab hiện) và có tin của người khác: báo đã xem
  const lastIncomingId = [...messages].reverse().find((m) => m.senderId !== `g:${record?.info.guestId}`)?.id ?? 0;
  useEffect(() => {
    if (!record || !lastIncomingId) return;
    const mark = () => {
      if (document.visibilityState === 'visible') void markGuestRead(record.sessionToken, lastIncomingId).catch(() => undefined);
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [record, lastIncomingId]);

  useEffect(() => {
    if (!record) return;
    let socket: WebSocket | null = null;
    let closed = false;
    let attempt = 0;
    let opened = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;
    const connect = () => {
      socket = new WebSocket(`${BASE_WS_URL}/api/v1/ws/chat-guest?token=${encodeURIComponent(record.sessionToken)}`);
      socket.onopen = () => {
        attempt = 0;
        if (opened) {
          void loadOlder(); // nối lại: tải bù tin đã lỡ
          void loadReceipts();
          void loadGroupCall();
        }
        opened = true;
        ping = setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('ping'), PING_MS);
      };
      socket.onmessage = (e) => {
        if (e.data === 'pong') return;
        try {
          const event = JSON.parse(e.data) as ChatSocketEvent;
          if (event.type === 'group_call') void loadGroupCall();
          if (event.type === 'message') {
            stopTyping(event.message.senderId);
            void toView(record, event.message).then((view) => setMessages((list) => merge(list, [view])));
          }
          // Sửa, thu hồi, cảm xúc: chỉ cập nhật tin đang có, không chèn tin cũ chưa tải
          if (event.type === 'message_update')
            void toView(record, event.message).then((view) => setMessages((list) => list.map((m) => (m.id === view.id ? view : m))));
          if (event.type === 'receipt' && event.userId !== `g:${record.info.guestId}`) setReceipts((list) => mergeReceipt(list, event));
          if (event.type === 'typing') {
            clearTimeout(typingTimers.current.get(event.userId));
            typingTimers.current.set(event.userId, setTimeout(() => stopTyping(event.userId), TYPING_TTL_MS));
            setTypers((all) => ({ ...all, [event.userId]: Date.now() }));
          }
        } catch {
          // gói tin không đọc được: bỏ qua
        }
      };
      socket.onclose = () => {
        clearInterval(ping);
        if (closed) return;
        retry = setTimeout(connect, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempt));
        attempt += 1;
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      clearInterval(ping);
      socket?.close();
    };
  }, [record, loadOlder, loadReceipts, loadGroupCall, stopTyping]);

  const encrypt = useCallback(
    async (text: string) => {
      const { info, roomKey } = record!;
      const payload = await encryptText(roomKey, text, { conversationId: info.conversationId, senderId: `g:${info.guestId}`, keyVersion: info.keyVersion });
      return { keyVersion: info.keyVersion, ...payload };
    },
    [record],
  );

  // Trang ảnh, tệp cho khung thông tin phòng
  const loadAttachmentPage = async (before?: number): Promise<{ hasMore: boolean; cursor: number | undefined; items: ChatMessageView[] }> => {
    if (!record) return { hasMore: false, cursor: undefined, items: [] };
    const page = await getGuestMessages(record.sessionToken, before, true);
    const views = await Promise.all(page.items.map((m) => toView(record, m)));
    return { hasMore: page.hasMore, cursor: page.items[page.items.length - 1]?.id, items: views };
  };

  const send = useCallback(
    async (text: string, rich: { reply?: ChatReplyRef; mentions?: ChatMention[] } = {}) => {
      if (!record) return;
      const full = richMessageText(text, rich);
      const saved = await sendGuestMessage(record.sessionToken, await encrypt(full));
      setMessages((list) => merge(list, [withRich({ ...saved, text: full })]));
    },
    [record, encrypt],
  );

  // Tệp: mã hóa ở máy bằng khóa riêng của tệp -> tải bản mã lên -> gửi tin chứa tên, loại và khóa của tệp
  const sendFile = async (
    file: File,
    { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal },
    extra?: { duration?: number; peaks?: number[] },
    reply?: ChatReplyRef,
  ) => {
    if (!record) return;
    const { blob, key, iv } = await encryptFile(await file.arrayBuffer());
    signal.throwIfAborted();
    const uploaded = await uploadGuestAttachment(record.sessionToken, blob, { onProgress, signal });
    const meta = isVideoMime(file.type) ? { ...(await videoMeta(file)), ...extra } : extra;
    const text = fileMessageText({ name: file.name.slice(0, 200), mime: file.type, size: file.size, key, iv, ...meta }, reply);
    const saved = await sendGuestMessage(record.sessionToken, { ...(await encrypt(text)), attachmentId: uploaded.id });
    setMessages((list) => merge(list, [withFile(saved, text)]));
  };

  const sendVoice = async (voice: VoiceResult, reply?: ChatReplyRef) => {
    const ext = voice.mime.includes('mp4') ? 'm4a' : voice.mime.includes('ogg') ? 'ogg' : 'webm';
    await sendFile(
      new File([voice.blob], `thoai-${Date.now()}.${ext}`, { type: voice.mime }),
      { onProgress: () => undefined, signal: new AbortController().signal },
      { duration: voice.seconds, peaks: await voicePeaks(voice.blob) },
      reply,
    );
  };

  const replace = (view: ChatMessageView) => setMessages((list) => list.map((m) => (m.id === view.id ? view : m)));

  const edit = async (message: ChatMessageView, text: string, mentions: ChatMention[]) => {
    if (!record || text === message.text) return;
    const full = richMessageText(text, { reply: message.reply ?? undefined, preview: message.preview, mentions });
    const saved = await updateGuestMessage(record.sessionToken, message.id, await encrypt(full));
    replace(withRich({ ...saved, text: full }));
  };

  const recall = async (messageId: number) => {
    if (!record) return;
    const saved = await recallGuestMessage(record.sessionToken, messageId);
    replace({ ...saved, text: RECALLED_TEXT });
  };

  const react = async (message: ChatMessageView, emoji: string) => {
    if (!record) return;
    const saved = await reactGuestMessage(record.sessionToken, message.id, emoji);
    replace({ ...message, reactions: saved.reactions ?? [] });
  };

  const loadEdits = async (message: ChatMessageView) => {
    if (!record) return [];
    const edits = await getGuestMessageEdits(record.sessionToken, message.id);
    return Promise.all(
      edits.map(async (e) => {
        const plain = e.keyVersion === record.info.keyVersion ? await decrypt(record, message, e.nonce, e.ciphertext) : null;
        return { at: e.createdAt, text: plain === null ? null : parseRich(plain).text };
      }),
    );
  };

  const notifyTyping = () => {
    const now = Date.now();
    if (!record || now - lastTypingSent.current < 3000) return;
    lastTypingSent.current = now;
    void sendGuestTyping(record.sessionToken).catch(() => undefined);
  };

  return {
    state: phase.state,
    invite: phase.state === 'verify' ? phase.invite : null,
    hasSecret,
    info: record?.info ?? null,
    messages,
    people,
    hasMore,
    loadError,
    loadOlder,
    loadAttachmentPage,
    send,
    sendFile,
    sendVoice,
    edit,
    recall,
    react,
    loadEdits,
    notifyTyping,
    receipts,
    typingIds: Object.keys(typers),
    canCall,
    groupCall,
    loadGroupCall,
    sessionToken: record?.sessionToken ?? '',
    roomKey: record?.roomKey ?? null,
    loadAttachment: (attachmentId: number) => getGuestAttachment(record?.sessionToken ?? '', attachmentId),
    sendOtp: () => sendGuestOtp(code),
    verify,
  };
}

export type GuestRoom = ReturnType<typeof useGuestRoom>;
