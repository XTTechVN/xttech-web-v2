'use client';

import { useEffect, useRef } from 'react';
import { getPendingChatCall, sendChatCallSignal } from '@/actions/chat';
import type { IncomingCall } from '@/hooks';
import type { NativeCallAction } from '@/types';
import { NativeCall } from '@/utils/native-call';

interface Options {
  enabled: boolean;
  /** WebSocket chat đang mở */
  socketOpen: boolean;
  receiveIncoming: (incoming: IncomingCall, ring: boolean) => void;
  answerWhenReady: (callId: string) => void;
  setPageVisible: (visible: boolean) => void;
}

const isVisible = (): boolean => document.visibilityState === 'visible';

/**
 * Cuộc gọi đến mà WebSocket chưa/không báo kịp (mở app từ trạng thái tắt, quay lại từ nền, socket vừa nối lại):
 * hỏi native "người dùng đã bấm gì" và hỏi máy chủ "có cuộc nào đang đổ chuông tới mình".
 * Chỉ dựa vào máy chủ để biết cuộc gọi còn sống; native chỉ cho biết người dùng chọn gì.
 */
export function usePendingCallSync({ enabled, socketOpen, receiveIncoming, answerWhenReady, setPageVisible }: Options) {
  const ref = useRef({ receiveIncoming, answerWhenReady, setPageVisible });
  const syncRef = useRef<(given?: NativeCallAction) => Promise<void>>(async () => undefined);
  const openedBefore = useRef(false);

  useEffect(() => {
    ref.current = { receiveIncoming, answerWhenReady, setPageVisible };
  });

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const sync = async (given?: NativeCallAction) => {
      const [native, pending] = await Promise.all([
        given ?? NativeCall.getPendingAction(),
        getPendingChatCall().then((res) => res.call).catch(() => null),
      ]);
      // Cuộc gọi đã hết hạn / người gọi đã cúp / máy chủ không biết: bỏ qua êm
      if (!active || !pending || (native.callId && native.callId !== pending.callId)) return;
      const expiresAt = Date.parse(pending.expiresAt);
      if (!(expiresAt > Date.now())) return;

      if (native.action === 'decline') {
        // Bấm Từ chối khi app đang tắt: native chỉ tắt được chuông, báo cho người gọi là việc của mình
        void sendChatCallSignal(pending.conversationId, { callId: pending.callId, kind: 'reject', video: pending.video }).catch(() => undefined);
        void NativeCall.cancelCall(pending.callId);
        return;
      }
      ref.current.receiveIncoming(
        { callId: pending.callId, conversationId: pending.conversationId, fromId: pending.fromId, fromName: pending.fromName, fromAvatar: pending.fromAvatar, video: pending.video, expiresAt },
        native.action !== 'answer',
      );
      if (native.action === 'answer') ref.current.answerWhenReady(pending.callId);
    };
    syncRef.current = sync;

    // Mở app / vừa đăng nhập
    void sync();

    const onVisibility = () => {
      if (!isVisible()) {
        ref.current.setPageVisible(false);
        return;
      }
      // Quay lại từ nền: xử lý hành động native và cuộc gọi còn đổ chuông trước, rồi mới quyết định reo
      void sync().finally(() => active && ref.current.setPageVisible(true));
    };
    document.addEventListener('visibilitychange', onVisibility);

    // App đang chạy mà người dùng bấm trên thông báo/giao diện toàn màn hình
    let removeListener: (() => void) | null = null;
    void NativeCall.onCallAction((action) => void sync(action)).then((remove) => {
      if (active) removeListener = remove;
      else remove();
    });

    return () => {
      active = false;
      syncRef.current = async () => undefined;
      document.removeEventListener('visibilitychange', onVisibility);
      removeListener?.();
    };
  }, [enabled]);

  // Socket nối lại (không tính lần mở đầu tiên, đã có lần hỏi lúc khởi động): lời mời đến trong lúc đứt kết nối
  useEffect(() => {
    if (!socketOpen) return;
    if (openedBefore.current) void syncRef.current();
    openedBefore.current = true;
  }, [socketOpen]);
}
