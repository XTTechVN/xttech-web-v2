'use client';

import { createContext, useContext, useEffect, useRef } from 'react';
import type { CallInfo } from '@/hooks';
import type { ChatCallMeta, ChatConversation, ChatSocketEvent } from '@/types';

/** Sự kiện chuyển cho trang chat; tín hiệu gọi do provider tự xử lý */
export type ChatMessagingEvent = Exclude<ChatSocketEvent, { type: 'call' | 'group_call' }>;

export interface ChatSocketListener {
  onEvent: (event: ChatMessagingEvent) => void;
  /** Socket nối lại sau khi đứt: tải bù tin đã lỡ */
  onReconnect: () => void;
}

export type CallFinishedHandler = (conversationId: number, meta: ChatCallMeta) => void;

export interface ChatCallContextValue {
  /** Cuộc gọi hiện tại (đến, đi, đang nói, vừa kết thúc), ở bất kỳ trang nào */
  call: CallInfo | null;
  /** Mở "Kiểm tra nhận cuộc gọi"; `null` khi không áp dụng (không phải app Android, APK cũ, không có quyền gọi) */
  openCallReadiness: (() => void) | null;
  /** Có quyền gọi (chat:call + chat:create) */
  canCall: boolean;
  /** Gọi đi: trang chat biết người đối diện nên truyền vào */
  start: (conversationId: number, video: boolean, peer: CallInfo['peer']) => Promise<void>;
  /** Gọi nhóm: `activeId` là nhóm đang gọi; `join` vào cuộc của nhóm, chưa có thì mở cuộc mới */
  groupCall: { activeId: number | null; join: (conversation: ChatConversation, video: boolean) => void };
  /** Đăng ký nhận sự kiện tin nhắn/nhóm/biên nhận từ socket chung (sự kiện cuộc gọi do provider tự xử lý) */
  subscribeSocket: (listener: ChatSocketListener) => () => void;
  /** Đăng ký nhận kết quả cuộc gọi ĐI để ghi vào cuộc trò chuyện; không ai đăng ký thì bỏ qua việc ghi */
  subscribeFinished: (handler: CallFinishedHandler) => () => void;
}

export const ChatCallContext = createContext<ChatCallContextValue | null>(null);

export function useChatCall(): ChatCallContextValue {
  const value = useContext(ChatCallContext);
  if (!value) throw new Error('useChatCall phải nằm trong ChatCallProvider');
  return value;
}

/** Nhận sự kiện từ socket chung trong suốt vòng đời component (trang chat); không mở thêm kết nối */
export function useChatSocketEvents(onEvent: ChatSocketListener['onEvent'], onReconnect: ChatSocketListener['onReconnect']) {
  const { subscribeSocket } = useChatCall();
  const ref = useRef({ onEvent, onReconnect });

  useEffect(() => {
    ref.current = { onEvent, onReconnect };
  });

  useEffect(() => subscribeSocket({ onEvent: (event) => ref.current.onEvent(event), onReconnect: () => ref.current.onReconnect() }), [subscribeSocket]);
}

/** Nhận kết quả cuộc gọi đi vừa kết thúc trong suốt vòng đời component */
export function useCallFinished(handler: CallFinishedHandler) {
  const { subscribeFinished } = useChatCall();
  const ref = useRef(handler);

  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => subscribeFinished((conversationId, meta) => ref.current(conversationId, meta)), [subscribeFinished]);
}
