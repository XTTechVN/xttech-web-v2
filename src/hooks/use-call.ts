'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getChatIceServers, sendChatCallSignal } from '@/actions/chat';
import { mediaErrorText, newCallId } from '@/utils/chat-call';
import { startRingtone, stopRingtone } from '@/utils/chat-ringtone';
import { NativeCall } from '@/utils/native-call';
import type { ChatCallData, ChatCallKind, ChatCallMeta, ChatSocketEvent } from '@/types';

type CallEvent = Extract<ChatSocketEvent, { type: 'call' }>;
export type CallPhase = 'outgoing' | 'incoming' | 'connecting' | 'active' | 'ended';
export type EndReason = 'ended' | 'missed' | 'declined' | 'busy' | 'failed';

export interface CallInfo {
  callId: string;
  conversationId: number;
  peer: { id: string; name: string; avatar?: string };
  video: boolean;
  outgoing: boolean;
  phase: CallPhase;
  startedAt: number | null;
  endReason?: EndReason;
  /** Cuộc gọi đến: quá mốc này (ms) thì thôi đổ chuông, kể cả khi đồng hồ trang bị đóng băng lúc ở nền */
  expiresAt?: number;
}

/** Lời mời gọi đến (từ WebSocket, từ `/chat/calls/pending` hoặc từ thông báo native) */
export interface IncomingCall {
  callId: string;
  conversationId: number;
  fromId: string;
  fromName: string;
  fromAvatar?: string | null;
  video: boolean;
  /** ms; bỏ trống = tính từ lúc nhận */
  expiresAt?: number;
}

interface Options {
  meId: string;
  /** WebSocket chat đã mở: chỉ trả lời tự động khi đã nghe được tín hiệu (không thì `offer` của người gọi tới trước bị mất) */
  socketReady: boolean;
  /** Người gọi ghi lại cuộc gọi vào cuộc trò chuyện (tin mã hóa như tin thường) */
  onFinished: (conversationId: number, meta: ChatCallMeta) => void;
}

const RING_TIMEOUT_MS = 45_000;
const DISCONNECT_GRACE_MS = 8_000;
const ENDED_SHOW_MS = 2_500;
const MAX_HANDLED = 50;

const isPageVisible = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'visible';

/** Gọi thoại/video 1-1 bằng WebRTC; tín hiệu đi qua REST + /ws/chat, âm thanh và hình đi thẳng giữa hai trình duyệt */
export function useCall({ meId, socketReady, onFinished }: Options) {
  const [call, setCall] = useState<CallInfo | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState('');
  // Cuộc gọi đến được yêu cầu trả lời tự động (bấm Trả lời trên thông báo native), chờ socket mở
  const [answerId, setAnswerId] = useState<string | null>(null);
  const callRef = useRef<CallInfo | null>(null);
  const pcRef = useRef<Promise<RTCPeerConnection> | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const timers = useRef<{ ring?: ReturnType<typeof setTimeout>; drop?: ReturnType<typeof setTimeout>; hide?: ReturnType<typeof setTimeout> }>({});
  const optionsRef = useRef({ onFinished });
  const ringing = useRef(false);
  const answerRef = useRef<string | null>(null);
  const answeredRef = useRef<string | null>(null);
  // Cuộc gọi đến đã xử lý xong (nghe, từ chối, nhỡ): lời mời cũ còn trong `/calls/pending` không được đổ chuông lại
  const handled = useRef<Set<string>>(new Set());

  useEffect(() => {
    optionsRef.current = { onFinished };
  });

  const update = (next: CallInfo | null) => {
    callRef.current = next;
    setCall(next);
  };

  const markHandled = (callId: string) => {
    if (handled.current.size >= MAX_HANDLED) handled.current.clear();
    handled.current.add(callId);
  };

  const signal = (c: CallInfo, kind: ChatCallKind, data?: ChatCallData) =>
    sendChatCallSignal(c.conversationId, { callId: c.callId, kind, video: c.video, data }).catch(() => undefined);

  const ringOn = () => {
    if (ringing.current) return;
    ringing.current = true;
    startRingtone();
  };

  const ringOff = () => {
    ringing.current = false;
    stopRingtone();
  };

  const release = () => {
    ringOff();
    clearTimeout(timers.current.ring);
    clearTimeout(timers.current.drop);
    const pc = pcRef.current;
    pcRef.current = null;
    void pc?.then((p) => p.close()).catch(() => undefined);
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
    pendingIce.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setMicOn(true);
    setCamOn(true);
  };

  /** Kết thúc cuộc gọi hiện tại. `notify`: báo cho người kia (chuyển `reject` nếu mình từ chối cuộc đang đổ chuông) */
  const finish = (reason: EndReason, notify: boolean) => {
    const c = callRef.current;
    if (!c || c.phase === 'ended') return;
    if (notify) void signal(c, c.phase === 'incoming' ? 'reject' : 'end');
    const seconds = c.startedAt ? Math.round((Date.now() - c.startedAt) / 1000) : 0;
    release();
    if (!c.outgoing) {
      markHandled(c.callId);
      void NativeCall.cancelCall(c.callId); // thông báo/chuông native của cuộc này không còn ý nghĩa
    }
    if (c.outgoing) {
      const result = c.startedAt ? 'ended' : reason === 'declined' || reason === 'busy' ? 'declined' : 'missed';
      optionsRef.current.onFinished(c.conversationId, { video: c.video, result, seconds });
    }
    if (c.phase === 'incoming') {
      update(null); // cuộc gọi đến chưa nghe: người nhận không cần màn kết thúc
      return;
    }
    update({ ...c, phase: 'ended', endReason: reason });
    timers.current.hide = setTimeout(() => callRef.current?.callId === c.callId && update(null), ENDED_SHOW_MS);
  };

  const createPeer = (c: CallInfo, stream: MediaStream): Promise<RTCPeerConnection> => {
    const promise = (async () => {
      const { iceServers } = await getChatIceServers();
      const pc = new RTCPeerConnection({ iceServers: iceServers.map((s) => ({ urls: s.urls, username: s.username ?? undefined, credential: s.credential ?? undefined })) });
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.onicecandidate = (e) => e.candidate && void signal(c, 'ice', { candidate: e.candidate.toJSON() });
      pc.ontrack = (e) => setRemoteStream(e.streams[0] ?? new MediaStream([e.track]));
      pc.onconnectionstatechange = () => {
        clearTimeout(timers.current.drop);
        if (pc.connectionState === 'connected') {
          const cur = callRef.current;
          if (cur?.callId === c.callId && cur.phase !== 'active') update({ ...cur, phase: 'active', startedAt: Date.now() });
        } else if (pc.connectionState === 'failed') finish('failed', true);
        else if (pc.connectionState === 'disconnected') timers.current.drop = setTimeout(() => finish('failed', true), DISCONNECT_GRACE_MS);
      };
      return pc;
    })();
    pcRef.current = promise;
    promise.catch(() => finish('failed', true));
    return promise;
  };

  const openMedia = async (video: boolean): Promise<MediaStream | null> => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false });
      localRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (e) {
      setError(mediaErrorText(e, video));
      return null;
    }
  };

  /** Gọi đi: trang chat truyền người đối diện (cuộc gọi đến thì tên/ảnh nằm trong lời mời) */
  const start = async (conversationId: number, video: boolean, peer: CallInfo['peer']) => {
    if (callRef.current) return;
    const stream = await openMedia(video);
    if (!stream) return;
    const c: CallInfo = { callId: newCallId(), conversationId, peer, video, outgoing: true, phase: 'outgoing', startedAt: null };
    update(c);
    await signal(c, 'invite');
    timers.current.ring = setTimeout(() => finish('missed', true), RING_TIMEOUT_MS);
  };

  /**
   * Trang đang hiện có cuộc gọi đến. iOS: CallKit đang reo cuộc này thì để nguyên (một chuông duy nhất, không `cancelCall`).
   * Còn lại: tắt thông báo native (tránh reo đôi) và tự reo, trừ khi đã được yêu cầu trả lời tự động.
   * Chờ native có thể mất tới 3 giây: kiểm lại cuộc gọi vẫn đang đổ chuông trước khi làm gì.
   */
  const ringWhenVisible = async (callId: string, ring: boolean) => {
    const owned = await NativeCall.ownsRinging(callId);
    const c = callRef.current;
    if (owned || c?.callId !== callId || c.phase !== 'incoming' || !isPageVisible()) return;
    void NativeCall.cancelCall(callId);
    if (ring && answerRef.current !== callId) ringOn();
  };

  /**
   * Nhận lời mời gọi đến. Chuông chỉ phát khi trang đang nhìn thấy; đang ở nền thì chỉ giữ trạng thái
   * (thông báo native lo phần reo) và sẽ reo khi trang hiện lại (`setPageVisible`). Trùng `callId` thì bỏ qua.
   */
  const receiveIncoming = (incoming: IncomingCall, ring = true) => {
    if (incoming.fromId === meId) return;
    const c = callRef.current;
    if (c?.callId === incoming.callId || handled.current.has(incoming.callId)) return;
    if (c && c.phase !== 'ended') {
      // Đang trong cuộc gọi khác: báo bận, không làm phiền
      void sendChatCallSignal(incoming.conversationId, { callId: incoming.callId, kind: 'reject', data: { reason: 'busy' } }).catch(() => undefined);
      return;
    }
    const now = Date.now();
    const expiresAt = Math.min(incoming.expiresAt ?? Infinity, now + RING_TIMEOUT_MS);
    if (expiresAt <= now) return;
    clearTimeout(timers.current.hide);
    update({
      callId: incoming.callId,
      conversationId: incoming.conversationId,
      peer: { id: incoming.fromId, name: incoming.fromName || 'Người dùng', avatar: incoming.fromAvatar ?? undefined },
      video: incoming.video,
      outgoing: false,
      phase: 'incoming',
      startedAt: null,
      expiresAt,
    });
    if (isPageVisible()) void ringWhenVisible(incoming.callId, ring);
    timers.current.ring = setTimeout(() => callRef.current?.callId === incoming.callId && finish('missed', false), expiresAt - now);
  };

  /** Trang hiện/ẩn: cuộc gọi đến chỉ reo khi nhìn thấy; hiện lại mà đã quá hạn thì coi như nhỡ */
  const setPageVisible = (visible: boolean) => {
    const c = callRef.current;
    if (!c || c.phase !== 'incoming') return;
    if (!visible) return ringOff();
    if (c.expiresAt && Date.now() >= c.expiresAt) return finish('missed', false);
    void ringWhenVisible(c.callId, true);
  };

  /** Trả lời tự động cuộc gọi đến này ngay khi WebSocket đã mở (màn hình hiện "Đang kết nối…" trong lúc chờ) */
  const answerWhenReady = (callId: string) => {
    answerRef.current = callId;
    setAnswerId(callId);
  };

  const accept = async () => {
    const c = callRef.current;
    if (!c || c.phase !== 'incoming') return;
    ringOff();
    clearTimeout(timers.current.ring);
    void NativeCall.cancelCall(c.callId);
    const stream = await openMedia(c.video);
    if (!stream) return finish('failed', true);
    const next: CallInfo = { ...c, phase: 'connecting' };
    update(next);
    void createPeer(next, stream);
    await signal(next, 'accept');
  };

  useEffect(() => {
    if (!socketReady || !answerId || call?.callId !== answerId || call.phase !== 'incoming' || answeredRef.current === answerId) return;
    answeredRef.current = answerId;
    void accept();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- accept chỉ đọc ref và setter, luôn dùng được bản mới nhất
  }, [socketReady, answerId, call]);

  const reject = () => finish('declined', true);
  const hangup = () => finish('ended', true);

  const toggleMic = () => {
    const track = localRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  const toggleCam = () => {
    const track = localRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  };

  const flushIce = async (pc: RTCPeerConnection) => {
    const queued = pendingIce.current.splice(0);
    await Promise.all(queued.map((candidate) => pc.addIceCandidate(candidate).catch(() => undefined)));
  };

  const handleSignal = useCallback(
    async (event: CallEvent) => {
      const c = callRef.current;
      if (event.kind === 'invite') {
        receiveIncoming({ callId: event.callId, conversationId: event.conversationId, fromId: event.from, fromName: event.fromName ?? '', fromAvatar: event.fromAvatar, video: event.video });
        return;
      }
      if (!c || c.callId !== event.callId) return;
      const fromMe = event.from === meId;
      if (fromMe) {
        // Tab khác của mình đã nhận hoặc từ chối: ngừng đổ chuông ở tab này
        if (c.phase === 'incoming' && (event.kind === 'accept' || event.kind === 'reject')) {
          release();
          markHandled(c.callId);
          void NativeCall.cancelCall(c.callId);
          update(null);
        }
        return;
      }
      if (event.kind === 'accept' && c.outgoing && c.phase === 'outgoing' && localRef.current) {
        clearTimeout(timers.current.ring);
        update({ ...c, phase: 'connecting' });
        const pc = await createPeer(c, localRef.current);
        await pc.setLocalDescription(await pc.createOffer());
        await signal(c, 'offer', { sdp: pc.localDescription?.toJSON() });
      } else if (event.kind === 'offer' && event.data?.sdp && pcRef.current) {
        const pc = await pcRef.current;
        await pc.setRemoteDescription(event.data.sdp);
        await flushIce(pc);
        await pc.setLocalDescription(await pc.createAnswer());
        await signal(c, 'answer', { sdp: pc.localDescription?.toJSON() });
      } else if (event.kind === 'answer' && event.data?.sdp && pcRef.current) {
        const pc = await pcRef.current;
        await pc.setRemoteDescription(event.data.sdp);
        await flushIce(pc);
      } else if (event.kind === 'ice' && event.data?.candidate) {
        const pc = await pcRef.current?.catch(() => null);
        if (pc?.remoteDescription) await pc.addIceCandidate(event.data.candidate).catch(() => undefined);
        else pendingIce.current.push(event.data.candidate);
      } else if (event.kind === 'reject') {
        finish(event.data?.reason === 'busy' ? 'busy' : 'declined', false);
      } else if (event.kind === 'end') {
        finish(c.phase === 'incoming' ? 'missed' : 'ended', false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mọi thứ khác đọc qua ref
    [meId],
  );

  // Gỡ hook (đăng xuất, đóng khu vực đã đăng nhập) giữa cuộc gọi thì cúp máy. Rời trang /chat KHÔNG gỡ hook này nữa.
  useEffect(() => {
    const t = timers.current;
    return () => {
      clearTimeout(t.hide);
      if (callRef.current && callRef.current.phase !== 'ended') finish('ended', true);
      else release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi gỡ
  }, []);

  // Đang chờ socket để trả lời: hiện "Đang kết nối…" thay cho nút Trả lời/Từ chối
  const shown: CallInfo | null = call && call.phase === 'incoming' && call.callId === answerId ? { ...call, phase: 'connecting' } : call;

  return {
    call: shown,
    localStream,
    remoteStream,
    micOn,
    camOn,
    error,
    clearError: () => setError(''),
    start,
    accept,
    reject,
    hangup,
    toggleMic,
    toggleCam,
    handleSignal,
    receiveIncoming,
    setPageVisible,
    answerWhenReady,
  };
}
