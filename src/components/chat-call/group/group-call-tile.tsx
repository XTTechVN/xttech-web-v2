'use client';

import { useEffect, useRef } from 'react';
import { Track, type Participant } from 'livekit-client';
import { MicOff } from 'lucide-react';
import { Avatar } from '@/components';
import { cn } from '@/utils/cn';
import { getFileUrl } from '@/utils/string';

interface Props {
  participant: Participant;
  avatar?: string;
  isMe: boolean;
  /** Lật ngang hình camera trước của chính mình */
  mirror: boolean;
  /** Thiết bị phát đã chọn; `undefined` = để máy tự chọn */
  sinkId?: string;
}

/** Một người trong cuộc gọi nhóm: hình (hoặc ảnh đại diện), tên, mic tắt, viền sáng khi đang nói */
export function GroupCallTile({ participant, avatar, isMe, mirror, sinkId }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const camera = participant.getTrackPublication(Track.Source.Camera);
  const video = camera && !camera.isMuted ? camera.videoTrack : undefined;
  const audio = isMe ? undefined : participant.getTrackPublication(Track.Source.Microphone)?.audioTrack;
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
    <li className="relative flex min-h-32 min-w-0 items-center justify-center overflow-hidden rounded-block bg-neutral-900">
      {video ? (
        <video ref={videoRef} autoPlay playsInline muted className={cn('absolute inset-0 size-full object-cover', mirror && '-scale-x-100')} />
      ) : (
        <Avatar src={avatar ? getFileUrl(avatar) : undefined} name={name} size="xl" />
      )}
      {!isMe && <audio ref={audioRef} autoPlay />}
      {/* Viền vẽ bên trong, đè lên hình, để khe giữa các ô luôn đủ 4px */}
      {participant.isSpeaking && <span aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-block ring-2 ring-inset ring-emerald-400" />}
      <span className="absolute bottom-1.5 left-1.5 z-20 flex max-w-[calc(100%-0.75rem)] items-center gap-1 rounded-control bg-black/50 px-2 py-0.5 text-xs text-white">
        {!participant.isMicrophoneEnabled && <MicOff size={12} aria-label="Đang tắt micro" className="flex-none text-red-400" />}
        <span className="truncate">{isMe ? 'Bạn' : name}</span>
      </span>
    </li>
  );
}
