'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AlertCircle, Download, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/chat-call';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  /** Tên video, đọc cho trình đọc màn hình */
  label: string;
  autoPlay?: boolean;
  className?: string;
  /** Báo kích thước thật của khung hình khi đã đọc được, để nơi dùng chọn khung ngang hay dọc */
  onDimensions?: (width: number, height: number) => void;
  /** Có thì hiện nút tải về ở góc trên phải (cùng ẩn/hiện với thanh điều khiển) */
  onDownload?: () => void;
}

const RATES = [1, 1.25, 1.5, 2, 0.75] as const;
const SEEK_STEP = 5;
const HIDE_AFTER_MS = 2500;

// iOS Safari chưa có Fullscreen API cho phần tử bất kỳ, chỉ có hàm riêng trên thẻ video
interface IosVideo extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
}

const time = (seconds: number) => formatDuration(Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0)));

function ControlButton({ label, onClick, children, className }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn('flex size-9 flex-none items-center justify-center rounded-control text-white active:bg-white/20 md:hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white', className)}
    >
      {children}
    </button>
  );
}

/**
 * Trình phát video dùng chung: bộ điều khiển riêng (phát/dừng, thanh tua, thời gian, tốc độ, tắt tiếng, toàn màn hình) thay cho
 * thanh mặc định của trình duyệt. Phím tắt khi đang chọn khung: Space/K phát-dừng, ←/→ tua 5 giây, M tắt tiếng, F toàn màn hình.
 */
export function VideoPlayer({ src, poster, label, autoPlay = false, className, onDimensions, onDownload }: VideoPlayerProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<IosVideo>(null);
  const hideTimer = useRef<number>(undefined);
  // Chạm lúc thanh điều khiển đang ẩn chỉ để hiện lại, không phát/dừng
  const wasHidden = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState<number>(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === boxRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const reveal = () => {
    setVisible(true);
    window.clearTimeout(hideTimer.current);
    if (videoRef.current && !videoRef.current.paused) hideTimer.current = window.setTimeout(() => setVisible(false), HIDE_AFTER_MS);
  };

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  };
  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (video) video.currentTime = Math.min(Math.max(0, video.currentTime + delta), video.duration || 0);
  };
  const toggleMute = () => {
    if (videoRef.current) videoRef.current.muted = !videoRef.current.muted;
  };
  const cycleRate = () => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = RATES[(RATES.indexOf(video.playbackRate as (typeof RATES)[number]) + 1) % RATES.length];
  };
  const toggleFullscreen = () => {
    const box = boxRef.current;
    const video = videoRef.current;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box?.requestFullscreen) void box.requestFullscreen().catch(() => undefined);
    else video?.webkitEnterFullscreen?.();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Phím trên nút con (Space/Enter) để nút tự xử lý
    if (e.target !== e.currentTarget && e.target !== videoRef.current) return;
    const actions: Record<string, () => void> = {
      ' ': toggle,
      k: toggle,
      ArrowLeft: () => seekBy(-SEEK_STEP),
      ArrowRight: () => seekBy(SEEK_STEP),
      m: toggleMute,
      f: toggleFullscreen,
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
    reveal();
  };

  if (failed) {
    return (
      <div role="alert" className={cn('flex aspect-video flex-col items-center justify-center gap-1 rounded-block bg-slate-900 p-4 text-center text-white', className)}>
        <AlertCircle size={22} aria-hidden />
        <p className="text-sm font-medium">Không phát được video</p>
        <p className="text-xs text-slate-300">Trình duyệt chưa hỗ trợ định dạng này. Hãy tải về để xem.</p>
      </div>
    );
  }

  const shown = visible || !playing;
  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={reveal}
      onPointerDown={() => { wasHidden.current = !(visible || !playing); reveal(); }}
      aria-label={`Trình phát video ${label}`}
      className={cn('@container group relative overflow-hidden rounded-block bg-black outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary', fullscreen && 'flex items-center rounded-none', className)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        playsInline
        preload="auto"
        aria-label={label}
        onClick={() => { if (wasHidden.current) wasHidden.current = false; else toggle(); }}
        onPlay={() => { setPlaying(true); reveal(); }}
        onPause={() => { setPlaying(false); setVisible(true); }}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => { setDuration(e.currentTarget.duration); onDimensions?.(e.currentTarget.videoWidth, e.currentTarget.videoHeight); }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted || e.currentTarget.volume === 0)}
        onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
        onError={() => setFailed(true)}
        className={cn('block w-full bg-black object-contain', fullscreen ? 'max-h-full' : 'max-h-80')}
      />

      {!playing && (
        <button type="button" onClick={toggle} aria-label="Phát" className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
          <Play size={26} aria-hidden className="ml-0.5 fill-slate-900" />
        </button>
      )}

      {onDownload && (
        <button
          type="button"
          onClick={onDownload}
          aria-label="Tải video về"
          title="Tải về"
          className={cn('absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-full bg-black/55 text-white transition-opacity active:bg-black/70 md:hover:bg-black/70', shown ? 'opacity-100' : 'pointer-events-none opacity-0')}
        >
          <Download size={18} aria-hidden />
        </button>
      )}

      <div className={cn('absolute inset-x-0 bottom-0 bg-black/55 px-1.5 pb-1 pt-1 transition-opacity', shown ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(current, duration || 0)}
          onChange={(e) => { if (videoRef.current) videoRef.current.currentTime = Number(e.target.value); }}
          aria-label="Tua video"
          aria-valuetext={`${time(current)} trên ${time(duration)}`}
          className="block h-5 w-full cursor-pointer accent-white"
        />
        <div className="flex items-center">
          <ControlButton label={playing ? 'Dừng' : 'Phát'} onClick={toggle}>
            {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
          </ControlButton>
          <span className="min-w-0 flex-1 whitespace-nowrap px-1 text-xs tabular-nums text-white">{time(current)}<span className="hidden @[14rem]:inline"> / {time(duration)}</span></span>
          <ControlButton label={`Tốc độ ${rate}x`} onClick={cycleRate} className="hidden w-10 text-xs font-medium tabular-nums @[14rem]:flex">{rate}x</ControlButton>
          <ControlButton label={muted ? 'Bật tiếng' : 'Tắt tiếng'} onClick={toggleMute}>
            {muted ? <VolumeX size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}
          </ControlButton>
          <ControlButton label={fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize size={18} aria-hidden /> : <Maximize size={18} aria-hidden />}
          </ControlButton>
        </div>
      </div>
    </div>
  );
}
