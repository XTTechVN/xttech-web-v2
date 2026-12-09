'use client';

import { useEffect, useRef } from 'react';
import { BASE_WS_URL } from '@/config';
import { useAuthStore } from '@/stores';
import type { ChatSocketEvent } from '@/types';

const PING_MS = 25_000;
const MAX_BACKOFF_MS = 30_000;

/** Nối /ws/chat: nhận tin mới (chỉ bản mã) và báo nhóm mới/đổi thành viên, tự nối lại khi đứt. `onReconnect` chạy khi nối lại để tải bù tin đã lỡ. */
export function useChatSocket(enabled: boolean, onEvent: (event: ChatSocketEvent) => void, onReconnect: () => void) {
  const eventRef = useRef(onEvent);
  const reconnectRef = useRef(onReconnect);

  useEffect(() => {
    eventRef.current = onEvent;
    reconnectRef.current = onReconnect;
  });

  useEffect(() => {
    if (!enabled) return;
    let socket: WebSocket | null = null;
    let closed = false;
    let attempt = 0;
    let hasOpened = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let pingTimer: ReturnType<typeof setInterval> | undefined;

    const connect = () => {
      socket = new WebSocket(`${BASE_WS_URL}/api/v1/ws/chat?token=${encodeURIComponent(useAuthStore.getState().accessToken)}`);
      socket.onopen = () => {
        attempt = 0;
        if (hasOpened) reconnectRef.current();
        hasOpened = true;
        pingTimer = setInterval(() => socket?.readyState === WebSocket.OPEN && socket.send('ping'), PING_MS);
      };
      socket.onmessage = (message) => {
        if (message.data === 'pong') return;
        try {
          const event = JSON.parse(message.data) as ChatSocketEvent;
          if (event.type === 'message' || event.type === 'conversation' || event.type === 'call' || event.type === 'message_update' || event.type === 'receipt') eventRef.current(event);
        } catch {
          // gói tin không đọc được: bỏ qua
        }
      };
      socket.onclose = () => {
        clearInterval(pingTimer);
        if (closed) return;
        retryTimer = setTimeout(connect, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempt));
        attempt += 1;
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(retryTimer);
      clearInterval(pingTimer);
      socket?.close();
    };
  }, [enabled]);
}
