'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Track, type LocalVideoTrack } from 'livekit-client';
import { ChevronLeft, Lock, Maximize2, Mic, MicOff, MonitorUp, MonitorX, Phone, PhoneOff, SwitchCamera, Video, VideoOff } from 'lucide-react';
import type { GroupCallSession } from '@/hooks';
import { canShareScreen, formatDuration, isShareCancelled, mediaErrorText } from '@/utils/chat-call';
import { cn } from '@/utils/cn';
import { AudioOutputIcon, AudioOutputMenu } from '../audio-output-menu';
import { useAudioOutput } from '../use-audio-output';
import { useDragPosition } from '../use-drag-position';
import { GroupCallShare } from './group-call-share';
import { GroupCallTile } from './group-call-tile';
import { useRoomVersion } from './use-room-version';

interface Props {
  session: GroupCallSession;
  onLeave: () => void;
  onError: (message: string) => void;
  /** Người xem là khách không đăng nhập */
  guest?: boolean;
}

const ROUND = 'inline-flex size-14 items-center justify-center rounded-full transition active:scale-95';
const GLASS = 'bg-white/20 text-white backdrop-blur-md';
const INVERTED = 'bg-white text-black';
const SMALL = 'inline-flex size-11 flex-none items-center justify-center rounded-full';
const HIDDEN = 'pointer-events-none absolute size-0 overflow-hidden opacity-0';

/** Số cột theo số người, để ô hình lấp đầy màn hình. Ở màn dọc số người lẻ thì ô cuối trải hết hàng */
const gridClass = (count: number) =>
  cn(
    count <= 1 ? 'grid-cols-1' : count === 2 ? 'grid-cols-1 md:grid-cols-2' : count <= 4 ? 'grid-cols-2' : count <= 9 ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-3 md:grid-cols-4',
    count === 3 && 'lg:grid-cols-3 [&>li:last-child]:col-span-2 lg:[&>li:last-child]:col-span-1',
    count > 4 && count <= 9 && count % 2 === 1 && '[&>li:last-child]:col-span-2 md:[&>li:last-child]:col-span-1',
  );

/** Nút tròn mờ có chữ bên dưới ở thanh điều khiển */
function Control({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="relative flex w-16 flex-col items-center gap-1.5 sm:w-20">
      {children}
      <span aria-hidden className="text-xs text-white drop-shadow">
        {label}
      </span>
    </div>
  );
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{formatDuration(Math.max(0, Math.round((now - since) / 1000)))}</span>;
}

/** Màn gọi nhóm toàn màn hình; thu nhỏ thành thanh nổi kéo được. Không gắn Esc để không rời nhầm */
export function GroupCallScreen({ session, onLeave, onError, guest }: Props) {
  const { room, title, startedAt, avatars } = session;
  useRoomVersion(room);
  const [mini, setMini] = useState(false);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const dragged = useDragPosition(box, mini);
  const [outputMenu, setOutputMenu] = useState(false);
  const [backCamera, setBackCamera] = useState(false);
  // Chỉ máy cảm ứng mới có camera trước / sau để đổi
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches);
  const [shareable] = useState(canShareScreen);
  const audioOut = useAudioOutput(!!startedAt, guest ? '' : `group-${session.conversationId}`, null);

  const me = room?.localParticipant;
  const people = room ? [room.localParticipant, ...room.remoteParticipants.values()] : [];
  const micOn = !!me?.isMicrophoneEnabled;
  const camOn = !!me?.isCameraEnabled;
  const connecting = !room || !startedAt;
  const sharing = !!me?.isScreenShareEnabled;
  // Mỗi lúc một người chia sẻ: nút của người khác bị khóa
  const sharer = people.find((p) => p.getTrackPublication(Track.Source.ScreenShare)?.track);
  const sharedBy = sharer && sharer !== me ? `${sharer.name || 'Người khác'} đang chia sẻ màn hình` : undefined;
  // Đang chia sẻ hoặc đang xem màn hình: camera thành dải ô nhỏ
  const stage = !mini && !!sharer;
  const status = connecting ? 'Đang kết nối…' : `${people.length} người`;

  const toggle = (kind: 'mic' | 'cam') => {
    const job = kind === 'mic' ? me?.setMicrophoneEnabled(!micOn) : me?.setCameraEnabled(!camOn);
    job?.catch((e) => onError(mediaErrorText(e, kind === 'cam')));
  };

  const toggleShare = () => {
    me
      ?.setScreenShareEnabled(!sharing, { audio: true, contentHint: 'detail' })
      // Thu nhỏ để người chia sẻ thao tác được trên trang
      .then(() => !sharing && setMini(true))
      .catch((e) => {
        if (!isShareCancelled(e)) onError('Không chia sẻ được màn hình.');
      });
  };

  const switchCamera = () => {
    const track = me?.getTrackPublication(Track.Source.Camera)?.videoTrack as LocalVideoTrack | undefined;
    track
      ?.restartTrack({ facingMode: backCamera ? 'user' : 'environment' })
      .then(() => setBackCamera(!backCamera))
      .catch((e) => onError(mediaErrorText(e, true)));
  };

  return (
    <div
      role="dialog"
      aria-modal={!mini}
      aria-label={`Cuộc gọi nhóm ${title}`}
      ref={setBox}
      style={mini && dragged ? { left: dragged.left, top: dragged.top, right: 'auto' } : undefined}
      className={cn(
        'fixed z-[300] flex flex-col font-body',
        mini
          ? 'right-3 top-[max(4rem,env(safe-area-inset-top))] w-[min(20rem,calc(100vw-1.5rem))] cursor-grab touch-none rounded-block bg-white text-slate-900 shadow-xl ring-1 ring-slate-300 active:cursor-grabbing'
          : 'inset-0 bg-black text-white',
      )}
    >
      {!mini && (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 bg-gradient-to-b from-black/60 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button type="button" onClick={() => setMini(true)} aria-label="Thu nhỏ cuộc gọi" title="Thu nhỏ để làm việc khác" className={cn(SMALL, GLASS, 'pointer-events-auto')}>
            <ChevronLeft size={22} />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <h2 className="truncate text-base font-semibold">{title}</h2>
            <p role="status" className="flex items-center justify-center gap-1.5 text-sm text-emerald-400">
              {connecting ? (
                'Đang kết nối…'
              ) : (
                <>
                  <Lock size={12} aria-label="Mã hóa đầu cuối" />
                  <Elapsed since={startedAt} />
                  {people.length === 1 && <span className="truncate text-white/70">· Đang chờ mọi người</span>}
                </>
              )}
            </p>
          </div>
          {touch && camOn ? (
            <button type="button" onClick={switchCamera} aria-label="Đổi camera trước sau" className={cn(SMALL, GLASS, 'pointer-events-auto')}>
              <SwitchCamera size={20} />
            </button>
          ) : (
            <span className="size-11 flex-none" />
          )}
        </header>
      )}
      {/* Khi thu nhỏ vẫn giữ màn chia sẻ và lưới (ẩn) để tiếng tiếp tục phát */}
      {sharer && (
        <GroupCallShare
          participant={sharer}
          isMe={sharer === me}
          sinkId={audioOut.sinkId}
          className={mini ? HIDDEN : 'mx-1 mb-1 mt-[calc(4.25rem+env(safe-area-inset-top))] flex-1 [@media(max-height:500px)]:mb-24 [@media(max-height:500px)]:mt-1'}
        />
      )}
      <ul
        className={cn(
          mini && HIDDEN,
          !mini && !stage && cn('grid min-h-0 flex-1 auto-rows-fr gap-1 overflow-y-auto p-1', gridClass(people.length)),
          stage &&
            'mb-[calc(8.75rem+env(safe-area-inset-bottom))] flex h-24 flex-none gap-1 overflow-x-auto px-1 [&>li]:min-h-0 [&>li]:w-28 [&>li]:flex-none sm:[&>li]:w-32 [&>li:first-child]:ml-auto [&>li:last-child]:mr-auto [@media(max-height:500px)]:hidden',
        )}
      >
        {people.map((p) => (
          <GroupCallTile key={p.identity} participant={p} avatar={avatars[p.identity]} isMe={p === me} mirror={p === me && !backCamera} sinkId={audioOut.sinkId} />
        ))}
      </ul>
      {mini && sharing && (
        <div className="flex items-center gap-2 border-b border-slate-200 py-1 pl-3 pr-2">
          <MonitorUp size={16} aria-hidden className="flex-none text-emerald-600" />
          <span className="min-w-0 flex-1 truncate text-sm">Đang chia sẻ màn hình</span>
          <button type="button" onClick={toggleShare} className="min-h-11 flex-none rounded-control px-3 text-sm font-medium text-red-600">
            Dừng chia sẻ
          </button>
        </div>
      )}
      {mini ? (
        <div className="flex items-center gap-2 p-2">
          <button type="button" onClick={() => setMini(false)} className="min-w-0 flex-1 rounded-control text-left">
            <span className="block truncate text-sm font-semibold">{title}</span>
            <span className="block text-xs text-slate-500">
              {status}
              {startedAt && (
                <>
                  {' · '}
                  <Elapsed since={startedAt} />
                </>
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => toggle('mic')}
            disabled={!room}
            aria-pressed={!micOn}
            aria-label={micOn ? 'Tắt micro' : 'Bật micro'}
            className={cn(SMALL, micOn ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-white')}
          >
            {micOn ? <Mic size={18} /> : <MicOff size={18} />}
          </button>
          <button type="button" onClick={() => setMini(false)} aria-label="Phóng to cuộc gọi" className={cn(SMALL, 'bg-slate-100 text-slate-700')}>
            <Maximize2 size={18} />
          </button>
          <button type="button" onClick={onLeave} aria-label="Rời cuộc gọi" className={cn(SMALL, 'bg-red-600 text-white')}>
            <PhoneOff size={18} />
          </button>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-start justify-center gap-1 bg-gradient-to-t from-black/60 to-transparent pb-[max(2.75rem,env(safe-area-inset-bottom))] pt-8 sm:gap-4 [@media(max-height:500px)]:pb-2 [@media(max-height:500px)]:pt-2">
          <Control label="Camera">
            <button
              type="button"
              onClick={() => toggle('cam')}
              disabled={!room}
              aria-pressed={!camOn}
              aria-label={camOn ? 'Tắt camera' : 'Bật camera'}
              className={cn(ROUND, camOn ? GLASS : INVERTED, 'disabled:opacity-50')}
            >
              {camOn ? <Video size={24} /> : <VideoOff size={24} />}
            </button>
          </Control>
          <Control label="Mic">
            <button
              type="button"
              onClick={() => toggle('mic')}
              disabled={!room}
              aria-pressed={!micOn}
              aria-label={micOn ? 'Tắt micro' : 'Bật micro'}
              className={cn(ROUND, micOn ? GLASS : INVERTED, 'disabled:opacity-50')}
            >
              {micOn ? <Mic size={24} /> : <MicOff size={24} />}
            </button>
          </Control>
          {shareable && (
            <Control label={sharing ? 'Dừng' : 'Chia sẻ'}>
              <button
                type="button"
                onClick={toggleShare}
                disabled={!room || !!sharedBy}
                aria-pressed={sharing}
                aria-label={sharing ? 'Dừng chia sẻ màn hình' : (sharedBy ?? 'Chia sẻ màn hình')}
                title={sharedBy}
                className={cn(ROUND, sharing ? INVERTED : GLASS, 'disabled:opacity-50')}
              >
                {sharing ? <MonitorX size={24} /> : <MonitorUp size={24} />}
              </button>
            </Control>
          )}
          {audioOut.available && (
            <Control label="Loa">
              {outputMenu && <AudioOutputMenu choices={audioOut.choices} onChoose={(id) => void audioOut.choose(id)} onClose={() => setOutputMenu(false)} />}
              <button
                type="button"
                onClick={() => (audioOut.listMode ? setOutputMenu((open) => !open) : audioOut.toggle())}
                aria-label={audioOut.label ? `Loa: ${audioOut.label}` : 'Đổi loa'}
                className={cn(ROUND, GLASS)}
              >
                <AudioOutputIcon kind={audioOut.kind} />
              </button>
            </Control>
          )}
          <Control label="Kết thúc">
            <button type="button" onClick={onLeave} aria-label="Rời cuộc gọi" className={cn(ROUND, 'bg-red-500 text-white')}>
              <Phone size={26} fill="currentColor" className="rotate-[135deg]" />
            </button>
          </Control>
        </div>
      )}
    </div>
  );
}
