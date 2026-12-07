'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BASE_WS_URL } from '@/config';
import {
  getGuestInvite,
  getGuestMessages,
  getGuestPeople,
  getGuestAttachment,
  getGuestRoom,
  guestErrorStatus,
  sendGuestMessage,
  sendGuestOtp,
  verifyGuestOtp,
} from '@/actions/chat/guest';
import { decryptText, encryptText, unwrapRoomKeyWithLink } from '@/utils/chat-crypto';
import { withFile } from '@/utils/chat-file';
import { clearGuestRecord, loadGuestRecord, saveGuestRecord, type GuestRecord } from '@/utils/chat-guest-storage';
import type { ChatMessage, ChatMessageView, GuestInviteView, GuestPerson, ChatSocketEvent } from '@/types';

const PING_MS = 25_000;
const MAX_BACKOFF_MS = 30_000;

type Phase = { state: 'loading' } | { state: 'invalid' } | { state: 'verify'; invite: GuestInviteView } | { state: 'chat'; record: GuestRecord };

const toView = async (record: GuestRecord, message: ChatMessage): Promise<ChatMessageView> => {
  if (message.keyVersion !== record.info.keyVersion) return { ...message, text: null };
  const text = await decryptText(record.roomKey, message.nonce, message.ciphertext, {
    conversationId: message.conversationId,
    senderId: message.senderId,
    keyVersion: message.keyVersion,
  });
  return withFile(message, text);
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
  const secretRef = useRef('');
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
        if (opened) void loadOlder(); // nối lại: tải bù tin đã lỡ
        opened = true;
        ping = setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('ping'), PING_MS);
      };
      socket.onmessage = (e) => {
        if (e.data === 'pong') return;
        try {
          const event = JSON.parse(e.data) as ChatSocketEvent;
          if (event.type === 'message') void toView(record, event.message).then((view) => setMessages((list) => merge(list, [view])));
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
  }, [record, loadOlder]);

  const send = useCallback(
    async (text: string) => {
      if (!record) return;
      const { info, roomKey, sessionToken } = record;
      const payload = await encryptText(roomKey, text, {
        conversationId: info.conversationId,
        senderId: `g:${info.guestId}`,
        keyVersion: info.keyVersion,
      });
      const saved = await sendGuestMessage(sessionToken, { keyVersion: info.keyVersion, ...payload });
      setMessages((list) => merge(list, [{ ...saved, text }]));
    },
    [record],
  );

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
    send,
    loadAttachment: (attachmentId: number) => getGuestAttachment(record?.sessionToken ?? '', attachmentId),
    sendOtp: () => sendGuestOtp(code),
    verify,
  };
}

export type GuestRoom = ReturnType<typeof useGuestRoom>;
