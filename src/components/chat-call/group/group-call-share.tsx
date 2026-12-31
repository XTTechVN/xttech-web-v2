'use client';

import { useEffect, useRef } from 'react';
import { Track, type Participant } from 'livekit-client';
import { MonitorUp } from 'lucide-react';
import { cn } from '@/utils/cn';

interface Props {
  participant: Participant;
  isMe: boolean;
  /** Thiết bị phát đã chọn; `undefined` = để máy tự chọn */
  sinkId?: string;
  className: string;
}

/** Màn hình đang được chia sẻ (không cắt cạnh) và tiếng đi kèm. Của chính mình thì không phát lại, tránh hình lồng nhau */
export function GroupCallShare({ participant, isMe, sinkId, className }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const video = isMe ? undefined : participant.getTrackPublication(Track.Source.ScreenShare)?.videoTrack;
  const audio = isMe ? undefined : participant.getTrackPublication(Track.Source.ScreenShareAudio)?.audioTrack;
  const name = participant.name || 'Người dùng';

  useEffect(() => {
    const el = videoRef.current;
    if (!video || !el) return;
    video.attach(el);
    return () => void video.detach(el);
  }, [video]);
  useEffect(() => {
    const el = audioRef.current;
    if (!audio || !el) return;
    audio.attach(el);
    return () => void audio.detach(el);
  }, [audio]);
  useEffect(() => {
    if (sinkId !== undefined) void audioRef.current?.setSinkId?.(sinkId).catch(() => undefined);
  }, [sinkId]);

  return (
    <div className={cn('relative flex min-h-0 items-center justify-center overflow-hidden rounded-block bg-neutral-900', className)}>
      {isMe ? (
        <p className="flex flex-col items-center gap-3 px-4 text-center text-sm text-white/80">
          <MonitorUp size={32} aria-hidden />
          Bạn đang chia sẻ màn hình
        </p>
      ) : (
        <>
          <video ref={videoRef} autoPlay playsInline muted aria-label={`Màn hình của ${name}`} className="absolute inset-0 size-full object-contain" />
          <audio ref={audioRef} autoPlay />
          <span className="absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate rounded-control bg-black/60 px-2 py-0.5 text-xs text-white">{name} đang chia sẻ màn hình</span>
        </>
      )}
    </div>
  );
}
