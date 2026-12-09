'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getChatIceServers, sendChatCallSignal } from '@/actions/chat';
import { mediaErrorText, newCallId } from '@/utils/chat-call';
import { startRingtone, stopRingtone } from '@/utils/chat-ringtone';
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
}

interface Options {
  meId: string;
  /** Tìm người đối diện của cuộc 1-1; không biết thì bỏ qua cuộc gọi */
  resolvePeer: (conversationId: number) => CallInfo['peer'] | null;
  /** Người gọi ghi lại cuộc gọi vào cuộc trò chuyện (tin mã hóa như tin thường) */
  onFinished: (conversationId: number, meta: ChatCallMeta) => void;
}

const RING_TIMEOUT_MS = 45_000;
const DISCONNECT_GRACE_MS = 8_000;
const ENDED_SHOW_MS = 2_500;

/** Gọi thoại/video 1-1 bằng WebRTC; tín hiệu đi qua REST + /ws/chat, âm thanh và hình đi thẳng giữa hai trình duyệt */
export function useCall({ meId, resolvePeer, onFinished }: Options) {
  const [call, setCall] = useState<CallInfo | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState('');
  const callRef = useRef<CallInfo | null>(null);
  const pcRef = useRef<Promise<RTCPeerConnection> | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const timers = useRef<{ ring?: ReturnType<typeof setTimeout>; drop?: ReturnType<typeof setTimeout>; hide?: ReturnType<typeof setTimeout> }>({});
  const optionsRef = useRef({ resolvePeer, onFinished });

  useEffect(() => {
    optionsRef.current = { resolvePeer, onFinished };
  });

  const update = (next: CallInfo | null) => {
    callRef.current = next;
    setCall(next);
  };

  const signal = (c: CallInfo, kind: ChatCallKind, data?: ChatCallData) =>
    sendChatCallSignal(c.conversationId, { callId: c.callId, kind, video: c.video, data }).catch(() => undefined);

  const release = () => {
    stopRingtone();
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

  const start = async (conversationId: number, video: boolean) => {
    const peer = optionsRef.current.resolvePeer(conversationId);
    if (callRef.current || !peer) return;
    const stream = await openMedia(video);
    if (!stream) return;
    const c: CallInfo = { callId: newCallId(), conversationId, peer, video, outgoing: true, phase: 'outgoing', startedAt: null };
    update(c);
    await signal(c, 'invite');
    timers.current.ring = setTimeout(() => finish('missed', true), RING_TIMEOUT_MS);
  };

  const accept = async () => {
    const c = callRef.current;
    if (!c || c.phase !== 'incoming') return;
    stopRingtone();
    clearTimeout(timers.current.ring);
    const stream = await openMedia(c.video);
    if (!stream) return finish('failed', true);
    const next: CallInfo = { ...c, phase: 'connecting' };
    update(next);
    void createPeer(next, stream);
    await signal(next, 'accept');
  };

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
        if (event.from === meId) return;
        const peer = optionsRef.current.resolvePeer(event.conversationId);
        if (!peer) return;
        if (c) {
          // Đang trong cuộc gọi khác: báo bận, không làm phiền
          void sendChatCallSignal(event.conversationId, { callId: event.callId, kind: 'reject', data: { reason: 'busy' } }).catch(() => undefined);
          return;
        }
        clearTimeout(timers.current.hide);
        update({ callId: event.callId, conversationId: event.conversationId, peer, video: event.video, outgoing: false, phase: 'incoming', startedAt: null });
        startRingtone();
        timers.current.ring = setTimeout(() => callRef.current?.callId === event.callId && finish('missed', false), RING_TIMEOUT_MS);
        return;
      }
      if (!c || c.callId !== event.callId) return;
      const fromMe = event.from === meId;
      if (fromMe) {
        // Tab khác của mình đã nhận hoặc từ chối: ngừng đổ chuông ở tab này
        if (c.phase === 'incoming' && (event.kind === 'accept' || event.kind === 'reject')) {
          release();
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

  // Rời trang chat giữa cuộc gọi thì cúp máy
  useEffect(() => {
    const t = timers.current;
    return () => {
      clearTimeout(t.hide);
      if (callRef.current && callRef.current.phase !== 'ended') finish('ended', true);
      else release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi gỡ
  }, []);

  return { call, localStream, remoteStream, micOn, camOn, error, clearError: () => setError(''), start, accept, reject, hangup, toggleMic, toggleCam, handleSignal };
}
