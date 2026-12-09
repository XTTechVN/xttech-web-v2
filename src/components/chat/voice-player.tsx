'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import { cn } from '@/utils/cn';
import { decryptFile } from '@/utils/chat-crypto';
import { formatDuration } from '@/utils/chat-call';
import { formatFileSize } from '@/utils/chat-file';
import { fallbackPeaks } from '@/utils/chat-voice';
import type { ChatFileMeta } from '@/types';

interface Props {
  attachmentId: number;
  file: ChatFileMeta;
  mine: boolean;
  load: (attachmentId: number) => Promise<ArrayBuffer>;
}

type State = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
const SEEK_STEP_SECONDS = 5;

/** Tin thoại: nút phát, sóng âm (bấm vào để tua), thời lượng và dung lượng. Chỉ tải và giải mã khi bấm phát lần đầu */
export function VoicePlayer({ attachmentId, file, mine, load }: Props) {
  const [state, setState] = useState<State>('idle');
  const [time, setTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const total = file.duration && file.duration > 0 ? file.duration : 0;
  const peaks = useMemo(() => file.peaks ?? fallbackPeaks(attachmentId), [file.peaks, attachmentId]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const toggle = async () => {
    if (state === 'loading') return;
    if (audioRef.current) {
      if (state === 'playing') audioRef.current.pause();
      else void audioRef.current.play();
      return;
    }
    setState('loading');
    try {
      const plain = await decryptFile(await load(attachmentId), file.key, file.iv);
      const url = URL.createObjectURL(new Blob([plain], { type: file.mime }));
      urlRef.current = url;
      const audio = new Audio(url);
      audio.onplay = () => setState('playing');
      audio.onpause = () => setState('paused');
      audio.ontimeupdate = () => setTime(audio.currentTime);
      audio.onended = () => {
        setState('idle');
        setTime(0);
      };
      audioRef.current = audio;
      await audio.play();
    } catch {
      setState('error');
    }
  };

  const seek = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !total) return;
    audio.currentTime = Math.min(total, Math.max(0, seconds));
    setTime(audio.currentTime);
  };

  const progress = total ? Math.min(1, time / total) : 0;
  const shown = state === 'playing' || state === 'paused' ? Math.floor(time) : total;
  const active = mine ? 'bg-white' : 'bg-primary';
  const idle = mine ? 'bg-white/40' : 'bg-slate-300';
  return (
    <div className="w-60 max-w-full" role="group" aria-label="Tin nhắn thoại">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggle}
          aria-label={state === 'playing' ? 'Tạm dừng' : 'Phát tin nhắn thoại'}
          className={cn('inline-flex size-10 flex-none items-center justify-center rounded-full shadow-sm', mine ? 'bg-white text-primary' : 'bg-primary text-white')}
        >
          {state === 'loading' ? <Loader2 size={18} className="animate-spin" /> : state === 'playing' ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
        </button>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Vị trí phát"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.floor(time)}
          aria-valuetext={`${formatDuration(Math.floor(time))} trên ${formatDuration(total)}`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') seek(time + SEEK_STEP_SECONDS);
            else if (e.key === 'ArrowLeft') seek(time - SEEK_STEP_SECONDS);
          }}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - box.left) / box.width) * total);
          }}
          className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-px rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {peaks.map((p, i) => (
            <span key={i} aria-hidden className={cn('min-w-0 max-w-[3px] flex-1 rounded-full', i / peaks.length < progress ? active : idle)} style={{ height: `${Math.max(14, p)}%` }} />
          ))}
        </div>
      </div>
      <p className={cn('mt-0.5 pl-[3.125rem] text-xs tabular-nums', mine ? 'text-white/80' : 'text-slate-500')}>
        {state === 'error' ? 'Không phát được' : `${formatDuration(shown)} · ${formatFileSize(file.size)}`}
      </p>
    </div>
  );
}
