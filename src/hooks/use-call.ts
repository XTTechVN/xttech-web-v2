'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getChatIceServers, reportChatCallDiagnostic, sendChatCallSignal } from '@/actions/chat';
import { isShareCancelled, mediaErrorText, newCallId } from '@/utils/chat-call';
import { startRingback, startRingtone, stopRingback, stopRingtone } from '@/utils/chat-ringtone';
import { NativeCall } from '@/utils/native-call';
import { useCallMonitor } from './use-call-monitor';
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
  /** Chuyển từ thoại sang video: `sent` = mình đã xin, `received` = người kia xin và đang chờ mình trả lời */
  upgrade?: 'sent' | 'received';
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
/** Mất kết nối: người gọi thử nối lại (ICE restart); quá mốc này vẫn chưa nối được mới cúp */
const RECOVER_MS = 20_000;
const RESTART_AFTER_MS = 3_000;
const MAX_RESTARTS = 4;
const ENDED_SHOW_MS = 2_500;
const UPGRADE_TIMEOUT_MS = 30_000;
const MAX_HANDLED = 50;

const isPageVisible = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'visible';

/** Gọi thoại/video 1-1 bằng WebRTC; tín hiệu đi qua REST + /ws/chat, âm thanh và hình đi thẳng giữa hai trình duyệt */
export function useCall({ meId, socketReady, onFinished }: Options) {
  const [call, setCall] = useState<CallInfo | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  // Camera đang dùng (trước/sau)
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState('');
  // Cuộc gọi đến được yêu cầu trả lời tự động (bấm Trả lời trên thông báo native), chờ socket mở
  const [answerId, setAnswerId] = useState<string | null>(null);
  const callRef = useRef<CallInfo | null>(null);
  const pcRef = useRef<Promise<RTCPeerConnection> | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const timers = useRef<{ ring?: ReturnType<typeof setTimeout>; drop?: ReturnType<typeof setTimeout>; hide?: ReturnType<typeof setTimeout>; upgrade?: ReturnType<typeof setTimeout>; restart?: ReturnType<typeof setTimeout> }>({});
  const restarts = useRef(0);
  const optionsRef = useRef({ onFinished });
  const ringing = useRef(false);
  const answerRef = useRef<string | null>(null);
  // Chia sẻ màn hình: luồng màn hình của mình và cờ người kia đang chia sẻ
  const screenRef = useRef<MediaStream | null>(null);
  const [sharing, setSharing] = useState(false);
  const [remoteSharing, setRemoteSharing] = useState(false);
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

  /** Báo chẩn đoán lên máy chủ (log `call_diag`): không chứa SDP hay địa chỉ IP */
  const report = (event: string, detail?: Record<string, unknown>) => {
    const c = callRef.current;
    if (c) void reportChatCallDiagnostic({ callId: c.callId, event, detail: { outgoing: c.outgoing, video: c.video, ...detail } }).catch(() => undefined);
  };

  const quality = useCallMonitor(() => pcRef.current, call?.phase === 'active' ? call.callId : null, report);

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
    stopRingback();
    clearTimeout(timers.current.ring);
    clearTimeout(timers.current.drop);
    clearTimeout(timers.current.upgrade);
    clearTimeout(timers.current.restart);
    restarts.current = 0;
    const pc = pcRef.current;
    pcRef.current = null;
    void pc?.then((p) => p.close()).catch(() => undefined);
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
    void NativeCall.stopCallService();
    screenRef.current?.getTracks().forEach((t) => t.stop());
    screenRef.current = null;
    setSharing(false);
    setRemoteSharing(false);
    pendingIce.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setMicOn(true);
    setFacing('user');
    setCamOn(true);
  };

  /** Kết thúc cuộc gọi hiện tại. `notify`: báo cho người kia (chuyển `reject` nếu mình từ chối cuộc đang đổ chuông) */
  const finish = (reason: EndReason, notify: boolean) => {
    const c = callRef.current;
    if (!c || c.phase === 'ended') return;
    if (notify) void signal(c, c.phase === 'incoming' ? 'reject' : 'end');
    const seconds = c.startedAt ? Math.round((Date.now() - c.startedAt) / 1000) : 0;
    report('end', { reason, seconds, notify });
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

  /** Chỉ người gọi (bên tạo offer) nối lại để hai bên không gửi offer chồng nhau */
  const restartIce = async (pc: RTCPeerConnection, c: CallInfo) => {
    if (!c.outgoing || callRef.current?.callId !== c.callId || pc.connectionState === 'connected' || pc.connectionState === 'closed') return;
    if (restarts.current >= MAX_RESTARTS) return;
    restarts.current += 1;
    report('ice_restart', { n: restarts.current });
    try {
      pc.restartIce();
      await pc.setLocalDescription(await pc.createOffer({ iceRestart: true }));
      await signal(c, 'offer', { sdp: pc.localDescription?.toJSON() });
      timers.current.restart = setTimeout(() => void restartIce(pc, c), RESTART_AFTER_MS * 2);
    } catch {
      /* peer đã đóng */
    }
  };

  const createPeer = (c: CallInfo, stream: MediaStream): Promise<RTCPeerConnection> => {
    const promise = (async () => {
      const { iceServers } = await getChatIceServers();
      // Chẩn đoán: micro đã bị hệ thống tắt tiếng / kết thúc trước khi nối chưa (iPhone gọi đi từng nghe không ra tiếng)
      const audio = stream.getAudioTracks()[0];
      report('local_audio', { state: audio?.readyState, muted: audio?.muted, enabled: audio?.enabled });
      const pc = new RTCPeerConnection({ iceServers: iceServers.map((s) => ({ urls: s.urls, username: s.username ?? undefined, credential: s.credential ?? undefined })) });
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const gathered: Record<string, number> = {};
      pc.onicecandidate = (e) => {
        if (!e.candidate) return;
        gathered[e.candidate.type ?? 'unknown'] = (gathered[e.candidate.type ?? 'unknown'] ?? 0) + 1;
        void signal(c, 'ice', { candidate: e.candidate.toJSON() });
      };
      // Lỗi xin TURN (sai thông tin xác thực, không tới được máy chủ) hiện ở đây; thiếu `relay` ở `gathered` cũng là dấu hiệu
      pc.onicecandidateerror = (e) => {
        const ev = e as RTCPeerConnectionIceErrorEvent;
        report('ice_error', { code: ev.errorCode, text: ev.errorText, url: ev.url });
      };
      pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && report('gathered', { candidates: gathered });
      pc.oniceconnectionstatechange = () => report(`ice_${pc.iceConnectionState}`);
      pc.ontrack = (e) => setRemoteStream(e.streams[0] ?? new MediaStream([e.track]));
      pc.onconnectionstatechange = () => {
        clearTimeout(timers.current.drop);
        clearTimeout(timers.current.restart);
        report(`pc_${pc.connectionState}`);
        if (pc.connectionState === 'connected') {
          restarts.current = 0;
          if (!c.outgoing && NativeCall.isIos()) void NativeCall.cancelCall(c.callId); // iOS: giờ mới kết thúc CallKit (xem `accept`)
          const cur = callRef.current;
          if (cur?.callId === c.callId && cur.phase !== 'active') update({ ...cur, phase: 'active', startedAt: Date.now() });
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          // Không cúp ngay: người gọi thử nối lại, người nhận chờ offer mới; hết RECOVER_MS vẫn chưa nối được mới cúp
          timers.current.drop = setTimeout(() => finish('failed', true), RECOVER_MS);
          timers.current.restart = setTimeout(() => void restartIce(pc, c), pc.connectionState === 'failed' ? 0 : RESTART_AFTER_MS);
        }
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
      // Micro đã mở lúc app còn ở phía trước: bật dịch vụ nền để tắt màn hình vẫn không mất micro
      void NativeCall.startCallService();
      return stream;
    } catch (e) {
      setError(mediaErrorText(e, video));
      return null;
    }
  };

  /**
   * iOS, người gọi: micro/camera mở từ lúc bắt đầu gọi, rồi nhạc chờ "tút… tút…" (Web Audio) phát suốt lúc đổ chuông, có thể
   * làm iOS tắt tiếng luồng thu đó. Bên nhận không bị vì mở micro đúng lúc nghe. Nên mở lại ngay trước khi nối; lỗi thì giữ luồng cũ.
   */
  const refreshMedia = async (callId: string, video: boolean, old: MediaStream): Promise<MediaStream> => {
    const oldAudio = old.getAudioTracks()[0];
    report('refresh_media', { state: oldAudio?.readyState, muted: oldAudio?.muted });
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false });
      if (callRef.current?.callId !== callId) {
        fresh.getTracks().forEach((t) => t.stop()); // cúp máy trong lúc xin micro: không để micro mới mở mồ côi
        return old;
      }
      fresh.getAudioTracks().forEach((t) => (t.enabled = oldAudio?.enabled ?? true)); // đã tắt micro lúc đang đổ chuông thì giữ tắt
      fresh.getVideoTracks().forEach((t) => (t.enabled = old.getVideoTracks()[0]?.enabled ?? true));
      old.getTracks().forEach((t) => t.stop());
      localRef.current = fresh;
      setLocalStream(fresh);
      setFacing('user');
      return fresh;
    } catch {
      return old;
    }
  };

  /** Gọi đi: trang chat truyền người đối diện (cuộc gọi đến thì tên/ảnh nằm trong lời mời) */
  const start = async (conversationId: number, video: boolean, peer: CallInfo['peer']) => {
    if (callRef.current) return;
    const stream = await openMedia(video);
    if (!stream) return;
    const c: CallInfo = { callId: newCallId(), conversationId, peer, video, outgoing: true, phase: 'outgoing', startedAt: null };
    update(c);
    startRingback(); // "tút… tút…" trong lúc đợi bắt máy; dừng khi người kia nhận hoặc cuộc gọi kết thúc (release)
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
    // iOS: kết thúc CallKit làm iOS gỡ audio session giữa lúc WebView đang mở micro → mất tiếng. Chờ cuộc gọi nối xong
    // (`pc_connected` bên dưới; thất bại thì `finish` cũng gọi cancelCall) rồi mới kết thúc CallKit. Android: tắt thông báo ngay.
    if (!NativeCall.isIos()) void NativeCall.cancelCall(c.callId);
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

  /** Lật camera trước/sau: mở camera mới rồi đổi track ngay trên đường gửi, không thương lượng lại. Lỗi: giữ camera cũ và báo */
  const flipCam = async () => {
    const local = localRef.current;
    const old = local?.getVideoTracks()[0];
    if (!local || !old) return;
    const next = facing === 'user' ? 'environment' : 'user';
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: next } } });
      const track = media.getVideoTracks()[0];
      const pc = await pcRef.current;
      const sender = pc?.getSenders().find((x) => x.track?.kind === 'video');
      if (!track || !sender || localRef.current !== local) {
        track?.stop();
        return;
      }
      track.enabled = old.enabled; // đang tắt camera thì lật xong vẫn tắt
      await sender.replaceTrack(track);
      local.removeTrack(old);
      old.stop();
      local.addTrack(track);
      setLocalStream(new MediaStream(local.getTracks()));
      setFacing(next);
    } catch {
      setError('Không lật được camera. Máy này có thể chỉ có một camera.');
    }
  };

  /** Mở camera và thêm vào cuộc gọi đang có (chưa thương lượng lại, người gọi sẽ gửi offer mới). Lỗi: báo và trả false */
  const addVideo = async (): Promise<boolean> => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      const track = media.getVideoTracks()[0];
      const local = localRef.current;
      const pc = await pcRef.current;
      if (!track || !local || !pc) {
        track?.stop();
        return false;
      }
      local.addTrack(track);
      pc.addTrack(track, local);
      setLocalStream(new MediaStream(local.getTracks()));
      setCamOn(true);
      return true;
    } catch (e) {
      setError(mediaErrorText(e, true));
      return false;
    }
  };

  const videoSender = async () => (await pcRef.current)?.getSenders().find((x) => x.track?.kind === 'video');

  /** Thôi chia sẻ: trả đường gửi hình về camera */
  const stopScreen = async () => {
    const screen = screenRef.current;
    const c = callRef.current;
    if (!screen || !c) return;
    screenRef.current = null;
    setSharing(false);
    const sender = await videoSender();
    screen.getTracks().forEach((t) => t.stop());
    await sender?.replaceTrack(localRef.current?.getVideoTracks()[0] ?? null).catch(() => undefined);
    await signal(c, 'screen_off');
  };

  /** Bật/tắt chia sẻ màn hình trong cuộc video: thay hình camera trên đường gửi, không thương lượng lại. Trả true khi vừa bắt đầu */
  const toggleScreen = async (): Promise<boolean> => {
    if (screenRef.current) {
      await stopScreen();
      return false;
    }
    const c = callRef.current;
    if (!c || c.phase !== 'active' || !c.video) return false;
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screen.getVideoTracks()[0];
      const sender = await videoSender();
      if (!track || !sender || callRef.current?.callId !== c.callId) {
        screen.getTracks().forEach((t) => t.stop()); // cúp máy trong lúc đang chọn màn hình
        return false;
      }
      track.contentHint = 'detail';
      await sender.replaceTrack(track);
      screenRef.current = screen;
      setSharing(true);
      track.onended = () => void stopScreen(); // bấm "Dừng chia sẻ" trên thanh của trình duyệt
      await signal(c, 'screen_on');
      return true;
    } catch (e) {
      if (!isShareCancelled(e)) setError('Không chia sẻ được màn hình.');
      return false;
    }
  };

  const clearUpgrade = () => {
    clearTimeout(timers.current.upgrade);
    const c = callRef.current;
    if (c?.upgrade) update({ ...c, upgrade: undefined });
  };

  /** Xin chuyển cuộc gọi thoại đang nói sang video; người kia đồng ý thì hai bên mới mở camera */
  const requestVideo = () => {
    const c = callRef.current;
    if (!c || c.phase !== 'active' || c.video || c.upgrade) return;
    update({ ...c, upgrade: 'sent' });
    void signal(c, 'upgrade');
    timers.current.upgrade = setTimeout(() => callRef.current?.upgrade === 'sent' && clearUpgrade(), UPGRADE_TIMEOUT_MS);
  };

  const acceptUpgrade = async () => {
    const c = callRef.current;
    if (!c || c.upgrade !== 'received') return;
    clearTimeout(timers.current.upgrade);
    const ok = await addVideo();
    const cur = callRef.current;
    if (!cur || cur.callId !== c.callId) return;
    update({ ...cur, video: ok ? true : cur.video, upgrade: undefined });
    await signal(cur, ok ? 'upgrade_accept' : 'upgrade_reject');
  };

  const declineUpgrade = () => {
    const c = callRef.current;
    if (!c || c.upgrade !== 'received') return;
    clearUpgrade();
    void signal(c, 'upgrade_reject');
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
      if (event.kind === 'upgrade' && c.phase === 'active' && !c.video) {
        if (c.upgrade === 'sent' && c.outgoing) return; // cả hai cùng xin: bên gọi giữ vai xin, bên nhận tự đồng ý bên dưới
        update({ ...c, upgrade: 'received' });
        clearTimeout(timers.current.upgrade);
        timers.current.upgrade = setTimeout(() => callRef.current?.upgrade === 'received' && clearUpgrade(), UPGRADE_TIMEOUT_MS);
        if (c.upgrade === 'sent') void acceptUpgrade();
      } else if (event.kind === 'upgrade_reject' && c.upgrade === 'sent') {
        clearUpgrade();
        setError(`${c.peer.name} chưa muốn chuyển sang video.`);
      } else if (event.kind === 'upgrade_accept' && c.upgrade === 'sent' && c.phase === 'active') {
        clearTimeout(timers.current.upgrade);
        const ok = await addVideo();
        const pc = await pcRef.current;
        if (!pc) return;
        if (!ok) pc.addTransceiver('video', { direction: 'recvonly' }); // camera lỗi: vẫn xem được hình người kia
        const next: CallInfo = { ...c, video: true, upgrade: undefined };
        update(next);
        await pc.setLocalDescription(await pc.createOffer());
        await signal(next, 'offer', { sdp: pc.localDescription?.toJSON() });
      } else if (event.kind === 'accept' && c.outgoing && c.phase === 'outgoing' && localRef.current) {
        clearTimeout(timers.current.ring);
        stopRingback();
        update({ ...c, phase: 'connecting' });
        const stream = NativeCall.isIos() ? await refreshMedia(c.callId, c.video, localRef.current) : localRef.current;
        if (callRef.current?.callId !== c.callId) return; // cúp máy trong lúc mở lại micro: release() đã dừng các track
        const pc = await createPeer(c, stream);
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
      } else if (event.kind === 'screen_on' || event.kind === 'screen_off') {
        setRemoteSharing(event.kind === 'screen_on');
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
    quality,
    error,
    clearError: () => setError(''),
    start,
    accept,
    reject,
    hangup,
    toggleMic,
    toggleCam,
    flipCam,
    facing,
    requestVideo,
    sharing,
    remoteSharing,
    toggleScreen,
    acceptUpgrade,
    declineUpgrade,
    handleSignal,
    receiveIncoming,
    setPageVisible,
    answerWhenReady,
  };
}
