'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { getChatConversations, sendChatCallSignal } from '@/actions/chat';
import { BASE_API_URL } from '@/config';
import { groupCallKey, useCall, useCan, useChatSocket, useGroupCall } from '@/hooks';
import { useAuthStore } from '@/stores';
import { useChatKeysStore } from '@/stores/useChatKeysStore';
import type { ChatCallMeta, ChatConversation, ChatSocketEvent } from '@/types';
import { loadUnlockedChatKey } from '@/utils/chat-key-storage';
import { NativeCall } from '@/utils/native-call';
import { CallOverlay } from './call-overlay';
import { CallReadinessDrawer, useCallReadiness } from './call-readiness';
import { ChatCallContext, type CallFinishedHandler, type ChatSocketListener } from './chat-call-context';
import { GroupCallIncoming, type IncomingGroupCall } from './group/group-call-incoming';
import { GroupCallScreen } from './group/group-call-screen';
import { usePendingCallSync } from './use-pending-call-sync';

/**
 * Sở hữu MỘT kết nối WebSocket chat và cuộc gọi cho cả khu vực đã đăng nhập (gắn ở AuthClientLayout):
 * cuộc gọi đến reo ở bất kỳ trang nào, không bị cúp khi rời /chat. Trang chat đăng ký nhận tin/biên nhận qua context.
 */
export function ChatCallProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const meId = useAuthStore((s) => s.user?.id) ?? '';
  const { can, isReady } = useCan();
  const socketEnabled = isAuthenticated && isReady && !!meId && can('chat:read');
  // Gọi 1-1 và gọi nhóm đều cần cả chat:create (đã đặt mã chat) và chat:call
  const canCall = can('chat:call') && can('chat:create');
  const [socketOpen, setSocketOpen] = useState(false);
  const socketListeners = useRef(new Set<ChatSocketListener>());
  // Thu nhỏ cuộc gọi thành thanh nổi; mở lại tự động khi có cuộc mới hoặc người kia xin chuyển sang video
  const [minimizedFor, setMinimizedFor] = useState<string | null>(null);
  const finishedHandlers = useRef(new Set<CallFinishedHandler>());

  const subscribeSocket = useCallback((listener: ChatSocketListener) => {
    socketListeners.current.add(listener);
    return () => void socketListeners.current.delete(listener);
  }, []);
  const subscribeFinished = useCallback((handler: CallFinishedHandler) => {
    finishedHandlers.current.add(handler);
    return () => void finishedHandlers.current.delete(handler);
  }, []);

  const callState = useCall({
    meId,
    socketReady: socketOpen,
    // Không có trang chat đang mở thì không ghi cuộc gọi vào cuộc trò chuyện (cần danh sách + khóa chat của trang đó)
    onFinished: (conversationId: number, meta: ChatCallMeta) => finishedHandlers.current.forEach((handler) => handler(conversationId, meta)),
  });

  const router = useRouter();
  const queryClient = useQueryClient();
  const group = useGroupCall(meId);
  const [incomingGroup, setIncomingGroup] = useState<IncomingGroupCall | null>(null);
  const inDirectCall = !!callState.call && callState.call.phase !== 'ended';

  const joinGroup = (conversation: ChatConversation, video: boolean) => {
    if (!canCall) return;
    if (inDirectCall) return group.setError('Bạn đang trong một cuộc gọi khác.');
    setIncomingGroup(null);
    void group.join(conversation, video);
  };

  /** Tham gia từ thông báo: ở bất kỳ trang nào, khóa chat lấy từ bản đã mở lưu trên máy */
  const joinFromNotice = async (notice: IncomingGroupCall) => {
    setIncomingGroup(null);
    if (!useChatKeysStore.getState().privateKey) {
      const saved = await loadUnlockedChatKey(meId);
      if (saved) useChatKeysStore.getState().setUnlocked(saved.privateKey, saved.publicKey);
    }
    if (!useChatKeysStore.getState().privateKey) {
      router.push(`/chat?c=${notice.conversationId}`);
      return group.setError('Nhập mã chat rồi bấm Tham gia.');
    }
    const conversation = await getChatConversations()
      .then((all) => all.find((c) => c.id === notice.conversationId))
      .catch(() => undefined);
    if (conversation) joinGroup(conversation, notice.video);
    else group.setError('Không vào được cuộc gọi. Hãy thử lại.');
  };

  const onGroupEvent = (event: Extract<ChatSocketEvent, { type: 'group_call' }>) => {
    void queryClient.invalidateQueries({ queryKey: groupCallKey(event.conversationId) });
    if (event.status === 'ended') {
      setIncomingGroup((current) => (current?.callId === event.callId ? null : current));
    } else if (!inDirectCall && !group.session) {
      setIncomingGroup({
        conversationId: event.conversationId,
        callId: event.callId,
        video: !!event.video,
        fromName: event.fromName ?? 'Người dùng',
        conversationName: event.conversationName ?? 'Nhóm',
      });
    }
  };

  useChatSocket(
    socketEnabled,
    (event: ChatSocketEvent) => {
      if (event.type === 'call') {
        if (!canCall) return;
        // Đang gọi nhóm thì báo bận cho cuộc 1-1 gọi tới
        if (group.session && event.kind === 'invite' && event.from !== meId) {
          void sendChatCallSignal(event.conversationId, { callId: event.callId, kind: 'reject', data: { reason: 'busy' } }).catch(() => undefined);
          return;
        }
        void callState.handleSignal(event);
        return;
      }
      if (event.type === 'group_call') {
        if (canCall) onGroupEvent(event);
        return;
      }
      socketListeners.current.forEach((listener) => listener.onEvent(event));
    },
    () => socketListeners.current.forEach((listener) => listener.onReconnect()),
    setSocketOpen,
  );

  const callId = callState.call?.callId;
  const minimized = !!callId && minimizedFor === callId && callState.call?.upgrade !== 'received';

  usePendingCallSync({
    enabled: socketEnabled && canCall,
    socketOpen,
    receiveIncoming: callState.receiveIncoming,
    answerWhenReady: callState.answerWhenReady,
    setPageVisible: callState.setPageVisible,
  });
  const callReadiness = useCallReadiness(socketEnabled && canCall);

  // App Android / iOS: cho native biết địa chỉ API để "Từ chối" (thông báo Android, CallKit iOS) và hỏi trạng thái cuộc gọi
  // (iOS) báo được cho máy chủ khi app tắt. iOS: in nhật ký cuộc gọi native một lần để dò lỗi (không có Mac xem log).
  useEffect(() => {
    if (!NativeCall.isSupported()) return;
    void NativeCall.configure(BASE_API_URL);
    void NativeCall.getCallLog().then((entries) => {
      if (entries.length > 0) console.info('[NativeCall] Nhật ký cuộc gọi iOS:', entries);
    });
  }, []);

  return (
    <ChatCallContext.Provider value={{ call: callState.call, canCall,
        start: async (...args) => (group.session ? group.setError('Bạn đang trong cuộc gọi nhóm.') : callState.start(...args)),
        groupCall: { activeId: group.session?.conversationId ?? null, join: joinGroup },
        subscribeSocket, subscribeFinished, openCallReadiness: callReadiness.open }}>
      {children}
      {callReadiness.readiness && (
        <CallReadinessDrawer isOpen={callReadiness.isOpen} onClose={callReadiness.close} readiness={callReadiness.readiness} />
      )}
      {callState.call && (
        <CallOverlay
          call={callState.call}
          localStream={callState.localStream}
          remoteStream={callState.remoteStream}
          micOn={callState.micOn}
          camOn={callState.camOn}
          quality={callState.quality}
          minimized={minimized}
          onMinimize={() => setMinimizedFor(callId ?? null)}
          onExpand={() => setMinimizedFor(null)}
          onAccept={() => void callState.accept()}
          onReject={callState.reject}
          onHangup={callState.hangup}
          onToggleMic={callState.toggleMic}
          onToggleCam={callState.toggleCam}
          onFlipCam={() => void callState.flipCam()}
          facing={callState.facing}
          onRequestVideo={callState.requestVideo}
          onAcceptUpgrade={() => void callState.acceptUpgrade()}
          onDeclineUpgrade={callState.declineUpgrade}
          sharing={callState.sharing}
          remoteSharing={callState.remoteSharing}
          onToggleScreen={callState.toggleScreen}
        />
      )}
      {group.session && <GroupCallScreen session={group.session} onLeave={group.leave} onError={group.setError} />}
      {incomingGroup && !group.session && !inDirectCall && (
        <GroupCallIncoming call={incomingGroup} onJoin={() => void joinFromNotice(incomingGroup)} onDismiss={() => setIncomingGroup(null)} />
      )}
      {(callState.error || group.error) && (
        <div role="alert" className="fixed inset-x-3 top-3 z-[310] mx-auto flex max-w-md items-start gap-2 rounded-block bg-red-600 px-4 py-3 text-sm text-white shadow-lg">
          <span className="min-w-0 flex-1">{callState.error || group.error}</span>
          <button type="button" onClick={() => {
              callState.clearError();
              group.setError('');
            }} className="flex-none font-medium underline">
            Đóng
          </button>
        </div>
      )}
    </ChatCallContext.Provider>
  );
}
