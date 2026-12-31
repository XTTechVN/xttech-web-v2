'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Minimize2, MonitorUp, MonitorX, Phone, PhoneOff, SwitchCamera, Video, VideoOff } from 'lucide-react';
import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import { canShareScreen, formatDuration } from '@/utils/chat-call';
import { getFileUrl } from '@/utils/string';
import type { CallInfo, EndReason } from '@/hooks';
import { qualityText, type CallQuality } from '@/utils/chat-call-stats';
import { AudioOutputIcon, AudioOutputMenu } from './audio-output-menu';
import { CallMini } from './call-mini';
import { SignalBars } from './signal-bars';
import { useAudioOutput } from './use-audio-output';
import { useDragPosition } from './use-drag-position';

interface Props {
  call: CallInfo;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  micOn: boolean;
  camOn: boolean;
  quality: CallQuality;
  /** Thu nhỏ thành thanh nổi để làm việc khác trong phần mềm; cuộc gọi vẫn chạy */
  minimized: boolean;
  onMinimize: () => void;
  onExpand: () => void;
  onAccept: () => void;
  onReject: () => void;
  onHangup: () => void;
  onToggleMic: () => void;
  onToggleCam: () => void;
  /** Có thì hiện nút lật camera trước/sau; máy chỉ có một camera thì bấm sẽ báo lỗi và giữ camera cũ */
  onFlipCam?: () => void;
  facing?: 'user' | 'environment';
  onRequestVideo: () => void;
  onAcceptUpgrade: () => void;
  onDeclineUpgrade: () => void;
  /** Mình / người kia đang chia sẻ màn hình */
  sharing: boolean;
  remoteSharing: boolean;
  /** Trả true khi vừa bắt đầu chia sẻ */
  onToggleScreen: () => Promise<boolean>;
}

const END_TEXT: Record<EndReason, string> = {
  ended: 'Cuộc gọi đã kết thúc',
  missed: 'Không trả lời',
  declined: 'Cuộc gọi bị từ chối',
  busy: 'Người này đang bận',
  failed: 'Mất kết nối',
};

const ROUND = 'inline-flex size-14 items-center justify-center rounded-full text-white shadow-lg transition active:scale-95';
/** Sóng lan quanh avatar lúc đổ chuông: số vòng nối đuôi nhau và nhịp mỗi vòng (giây) */
const RIPPLE_RINGS = 3;
const RIPPLE_SECONDS = 2.4;

function StreamVideo({ stream, muted, className, sinkId }: { stream: MediaStream | null; muted?: boolean; className?: string; sinkId?: string }) {
  const ref = useRef<HTMLVideoElement & { setSinkId?: (id: string) => Promise<void> }>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  // Đổi loa ngoài / loa trong cho tiếng người kia
  useEffect(() => {
    if (sinkId !== undefined) void ref.current?.setSinkId?.(sinkId).catch(() => undefined);
  }, [sinkId]);
  return <video ref={ref} autoPlay playsInline muted={muted} className={className} />;
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{formatDuration(Math.max(0, Math.round((now - since) / 1000)))}</span>;
}

/** Avatar tròn; `ripple`: các vòng sóng màu chủ đạo lan ra rồi mờ dần (như Zalo). Tắt khi máy bật "giảm chuyển động". */
function CallAvatar({ peer, ripple }: { peer: CallInfo['peer']; ripple: boolean }) {
  return (
    <div className="relative flex size-28 items-center justify-center">
      {ripple &&
        Array.from({ length: RIPPLE_RINGS }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute inset-0 rounded-full bg-primary/25 motion-safe:animate-ping"
            style={{ animationDuration: `${RIPPLE_SECONDS}s`, animationDelay: `${(i * RIPPLE_SECONDS) / RIPPLE_RINGS}s` }}
          />
        ))}
      <Avatar
        src={peer.avatar ? getFileUrl(peer.avatar) : undefined}
        name={peer.name}
        size="xl"
        className="relative size-28 text-3xl shadow-xl ring-1 ring-slate-300"
      />
    </div>
  );
}

// Màn cuộc gọi toàn màn hình (đến, đang gọi, đang nói, vừa kết thúc). Không gắn Esc để không đóng nhầm khi đang gọi
export function CallOverlay({
  call,
  localStream,
  remoteStream,
  micOn,
  camOn,
  quality,
  minimized,
  onMinimize,
  onExpand,
  onAccept,
  onReject,
  onHangup,
  onToggleMic,
  onToggleCam,
  onFlipCam,
  facing = 'user',
  onRequestVideo,
  onAcceptUpgrade,
  onDeclineUpgrade,
  sharing,
  remoteSharing,
  onToggleScreen,
}: Props) {
  const { phase, video, peer } = call;
  // Cuộc gọi đến chưa nghe và màn kết thúc luôn toàn màn hình
  const mini = minimized && (phase === 'outgoing' || phase === 'connecting' || phase === 'active');
  // Thanh thu nhỏ kéo đi chỗ khác được (chuột và cảm ứng)
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const dragged = useDragPosition(box, mini);
  const canMinimize = phase === 'outgoing' || phase === 'connecting' || phase === 'active';
  const [outputMenu, setOutputMenu] = useState(false);
  const audioOut = useAudioOutput(phase === 'active', call.callId, remoteStream); // chỉ chọn loa khi đã nối: đổi route giữa lúc WebRTC đang dựng audio session dễ gây mất tiếng trên iOS
  const showVideo = video && phase === 'active' && !mini;
  const miniVideo = video && phase === 'active' && mini;
  // Chỉ lúc đang xem hình người kia mới nền tối; còn lại (đổ chuông, gọi thoại, kết nối) nền trắng
  const light = !showVideo;
  const BTN_IDLE = light ? 'bg-slate-100 text-slate-700 ring-1 ring-slate-300' : 'bg-white/15';
  const BTN_OFF = light ? 'bg-slate-900 text-white' : 'bg-white text-slate-900';
  const kind = video ? 'video' : 'thoại';
  const [shareable] = useState(canShareScreen);
  // Thu nhỏ khi vừa chia sẻ để thao tác được trên trang
  const toggleScreen = () => void onToggleScreen().then((started) => started && onMinimize());
  const status =
    phase === 'incoming'
      ? `Cuộc gọi ${kind} đến`
      : phase === 'outgoing'
        ? 'Đang gọi…'
        : phase === 'connecting'
          ? 'Đang kết nối…'
          : phase === 'ended'
            ? END_TEXT[call.endReason ?? 'ended']
            : null;

  return (
    <div
      role="dialog"
      aria-modal={!mini}
      aria-label={`Cuộc gọi ${kind} với ${peer.name}`}
      ref={setBox}
      style={mini && dragged ? { left: dragged.left, top: dragged.top, right: 'auto' } : undefined}
      className={cn(
        'fixed z-[300] flex flex-col font-body',
        mini
          ? 'right-3 top-[max(4rem,env(safe-area-inset-top))] w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-block bg-white text-slate-900 shadow-xl ring-1 ring-slate-300 touch-none cursor-grab active:cursor-grabbing'
          : cn('inset-0', light ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'),
      )}
    >
      {/* Tiếng người kia: luôn có phần tử phát, cuộc gọi thoại thì ẩn hình */}
      <StreamVideo
        stream={remoteStream}
        sinkId={audioOut.sinkId}
        className={
          showVideo
            ? remoteSharing
              ? 'absolute inset-x-0 top-20 h-[calc(100%-12rem)] w-full object-contain' // màn hình chia sẻ: không cắt cạnh, chừa chỗ cho tên và nút
              : 'absolute inset-0 size-full object-cover'
            : miniVideo
              ? cn('aspect-video w-full bg-slate-900', remoteSharing ? 'object-contain' : 'object-cover')
              : 'pointer-events-none absolute size-0 opacity-0'
        }
      />
      {mini && (
        <CallMini
          call={call}
          status={status}
          elapsed={call.startedAt ? <Elapsed since={call.startedAt} /> : null}
          quality={quality}
          micOn={micOn}
          onToggleMic={onToggleMic}
          onHangup={onHangup}
          onExpand={onExpand}
          onStopShare={sharing ? toggleScreen : undefined}
        />
      )}
      {!mini && showVideo && localStream && camOn && !remoteSharing && (
        <StreamVideo
          stream={localStream}
          muted
          className={cn(
            'absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 h-32 w-24 rounded-block bg-slate-800 object-cover shadow-lg md:h-40 md:w-32',
            facing === 'user' && '-scale-x-100',
          )}
        />
      )}
      {!mini && (
        <>
          {canMinimize && (
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Thu nhỏ cuộc gọi"
              title="Thu nhỏ để làm việc khác"
              className={cn(
                'absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 inline-flex size-11 items-center justify-center rounded-full',
                light ? 'bg-slate-100 text-slate-700 ring-1 ring-slate-300' : 'bg-slate-900/50 text-white',
              )}
            >
              <Minimize2 size={20} />
            </button>
          )}
          <div
            className={cn(
              'relative z-10 flex flex-1 flex-col items-center px-4 pt-[max(3rem,env(safe-area-inset-top))] text-center',
              showVideo
                ? cn('items-start justify-start gap-1.5 pl-16 pt-[max(0.75rem,env(safe-area-inset-top))] text-left', remoteSharing ? 'pr-3' : 'pr-28 md:pr-40')
                : 'justify-center gap-2',
            )}
          >
            {!showVideo && <CallAvatar peer={peer} ripple={phase === 'outgoing' || phase === 'incoming'} />}
            <h2
              className={cn('max-w-full truncate text-xl font-semibold', showVideo ? 'rounded-control bg-slate-900/50 px-3 py-1 text-base' : 'mt-3')}
            >
              {peer.name}
            </h2>
            <p role="status" className={cn('text-sm', light ? 'text-slate-500' : 'rounded-control bg-slate-900/50 px-3 py-0.5 text-white/80')}>
              {status ?? (call.startedAt && <Elapsed since={call.startedAt} />)}
              {phase === 'active' && (
                <span className="ml-2 inline-flex items-center gap-1.5 align-middle">
                  <SignalBars quality={quality} onDark={!light} />
                  <span className="text-xs">{qualityText(quality.level)}</span>
                </span>
              )}
            </p>
            {showVideo && (sharing || remoteSharing) && (
              <p className="max-w-full truncate rounded-control bg-slate-900/50 px-3 py-0.5 text-sm text-white/80">
                {sharing ? 'Bạn' : peer.name} đang chia sẻ màn hình
              </p>
            )}
          </div>
          {call.upgrade === 'received' && (
            <div
              role="alertdialog"
              aria-label="Yêu cầu chuyển sang video"
              className="relative z-10 mx-4 mb-2 rounded-block bg-slate-100 p-4 text-center"
            >
              <p className="text-sm">{peer.name} muốn chuyển sang cuộc gọi video</p>
              <div className="mt-3 flex justify-center gap-3">
                <button type="button" onClick={onDeclineUpgrade} className="min-h-11 rounded-control bg-slate-200 px-5 text-sm font-medium">
                  Từ chối
                </button>
                <button
                  type="button"
                  onClick={onAcceptUpgrade}
                  className="min-h-11 rounded-control bg-emerald-600 px-5 text-sm font-medium text-white"
                >
                  Chấp nhận
                </button>
              </div>
            </div>
          )}
          {phase !== 'ended' && (
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 px-2 sm:gap-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
              {phase === 'incoming' ? (
                <>
                  <button type="button" onClick={onReject} aria-label="Từ chối" className={cn(ROUND, 'bg-red-600')}>
                    <PhoneOff size={24} />
                  </button>
                  <button type="button" onClick={onAccept} aria-label="Trả lời" className={cn(ROUND, 'bg-emerald-600')}>
                    {video ? <Video size={24} /> : <Phone size={24} />}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onToggleMic}
                    aria-pressed={!micOn}
                    aria-label={micOn ? 'Tắt micro' : 'Bật micro'}
                    className={cn(ROUND, micOn ? BTN_IDLE : BTN_OFF)}
                  >
                    {micOn ? <Mic size={24} /> : <MicOff size={24} />}
                  </button>
                  {audioOut.available && (
                    <div className="relative">
                      {outputMenu && audioOut.listMode && (
                        <AudioOutputMenu choices={audioOut.choices} onChoose={(id) => void audioOut.choose(id)} onClose={() => setOutputMenu(false)} />
                      )}
                      <button
                        type="button"
                        onClick={audioOut.listMode ? () => setOutputMenu((open) => !open) : audioOut.toggle}
                        aria-haspopup={audioOut.listMode ? 'menu' : undefined}
                        aria-expanded={audioOut.listMode ? outputMenu : undefined}
                        aria-pressed={audioOut.cycle || audioOut.listMode ? undefined : audioOut.speakerOn}
                        aria-label={
                          audioOut.listMode
                            ? 'Chọn thiết bị phát tiếng'
                            : audioOut.cycle
                              ? `Đang phát qua ${audioOut.label}. Bấm để đổi thiết bị`
                              : audioOut.speakerOn
                                ? 'Chuyển sang loa trong'
                                : 'Bật loa ngoài'
                        }
                        title={audioOut.cycle ? audioOut.label : undefined}
                        className={cn(ROUND, audioOut.speakerOn && !audioOut.cycle && !audioOut.listMode ? BTN_OFF : BTN_IDLE)}
                      >
                        <AudioOutputIcon kind={audioOut.kind} />
                      </button>
                    </div>
                  )}
                  {!video && phase === 'active' && (
                    <button
                      type="button"
                      onClick={onRequestVideo}
                      disabled={!!call.upgrade}
                      aria-label={call.upgrade === 'sent' ? 'Đang chờ người kia đồng ý video' : 'Chuyển sang video'}
                      title={call.upgrade === 'sent' ? 'Đang chờ người kia đồng ý' : 'Chuyển sang video'}
                      className={cn(ROUND, BTN_IDLE, 'disabled:opacity-50')}
                    >
                      <Video size={24} />
                    </button>
                  )}
                  {video && onFlipCam && camOn && !sharing && (
                    <button
                      type="button"
                      onClick={onFlipCam}
                      aria-label={facing === 'user' ? 'Chuyển sang camera sau' : 'Chuyển sang camera trước'}
                      className={cn(ROUND, BTN_IDLE)}
                    >
                      <SwitchCamera size={24} />
                    </button>
                  )}
                  {video && (
                    <button
                      type="button"
                      onClick={onToggleCam}
                      aria-pressed={!camOn}
                      aria-label={camOn ? 'Tắt camera' : 'Bật camera'}
                      className={cn(ROUND, camOn ? BTN_IDLE : BTN_OFF)}
                    >
                      {camOn ? <Video size={24} /> : <VideoOff size={24} />}
                    </button>
                  )}
                  {video && phase === 'active' && shareable && (
                    <button
                      type="button"
                      onClick={toggleScreen}
                      disabled={remoteSharing}
                      aria-pressed={sharing}
                      aria-label={sharing ? 'Dừng chia sẻ màn hình' : remoteSharing ? `${peer.name} đang chia sẻ màn hình` : 'Chia sẻ màn hình'}
                      title={sharing ? 'Dừng chia sẻ màn hình' : 'Chia sẻ màn hình'}
                      className={cn(ROUND, sharing ? BTN_OFF : BTN_IDLE, 'disabled:opacity-50')}
                    >
                      {sharing ? <MonitorX size={24} /> : <MonitorUp size={24} />}
                    </button>
                  )}
                  <button type="button" onClick={onHangup} aria-label="Kết thúc cuộc gọi" className={cn(ROUND, 'bg-red-600')}>
                    <PhoneOff size={24} />
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
