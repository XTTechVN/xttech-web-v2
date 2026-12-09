'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { formatDuration } from '@/utils/chat-call';

export const MAX_VOICE_SECONDS = 5 * 60;
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];

export interface VoiceResult {
  blob: Blob;
  seconds: number;
  /** Loại tệp không kèm tham số codec, ví dụ audio/webm */
  mime: string;
}

export const voiceSupported = (): boolean => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

const micErrorText = (error: unknown): string => {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Trình duyệt đang chặn micro. Hãy cho phép trong cài đặt trang rồi thử lại.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Không tìm thấy micro trên máy này.';
  if (name === 'NotReadableError') return 'Micro đang được ứng dụng khác dùng.';
  return 'Không ghi âm được. Thử lại sau.';
};

/** Ghi âm bằng MediaRecorder. `start` mở micro, `finish` dừng và trả bản ghi, `cancel` bỏ. Tự dừng ở 5 phút và gọi `onLimit` */
export function useVoiceRecorder(onError: (message: string) => void, onLimit: () => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedRef = useRef(0);
  const limitRef = useRef(onLimit);

  useEffect(() => {
    limitRef.current = onLimit;
  });

  const release = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setRecording(false);
    setSeconds(0);
  };

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedRef.current) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_VOICE_SECONDS) {
        clearInterval(timer);
        limitRef.current();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  // Đóng khung chat giữa chừng thì tắt micro
  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const start = async () => {
    if (recorderRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      streamRef.current = stream;
      recorderRef.current = recorder;
      startedRef.current = Date.now();
      recorder.start();
      setSeconds(0);
      setRecording(true);
    } catch (error) {
      onError(micErrorText(error));
    }
  };

  const finish = (): Promise<VoiceResult | null> =>
    new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder) return resolve(null);
      const elapsed = Math.max(1, Math.round((Date.now() - startedRef.current) / 1000));
      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        release();
        resolve(blob.size > 0 ? { blob, seconds: elapsed, mime: type.split(';')[0] } : null);
      };
      recorder.stop();
    });

  const cancel = () => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    recorder.onstop = release;
    recorder.stop();
  };

  return { recording, seconds, start, finish, cancel };
}

interface BarProps {
  seconds: number;
  sending: boolean;
  onCancel: () => void;
  onSend: () => void;
}

/** Thanh đang ghi âm thay cho ô nhập: bỏ, thời gian, gửi */
export function RecordingBar({ seconds, sending, onCancel, onSend }: BarProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Đang ghi âm">
      <button type="button" onClick={onCancel} disabled={sending} aria-label="Bỏ bản ghi âm" className="inline-flex size-11 flex-none items-center justify-center rounded-full text-slate-600 active:bg-slate-100 md:size-10 md:hover:bg-slate-100">
        <Trash2 size={20} />
      </button>
      <div role="timer" aria-label={`Đã ghi ${formatDuration(seconds)}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-[22px] bg-slate-100 px-4 md:min-h-10">
        <span aria-hidden className="size-2.5 flex-none animate-pulse rounded-full bg-red-600" />
        <span className="text-sm tabular-nums text-slate-900">{formatDuration(seconds)}</span>
        <span className="truncate text-sm text-slate-500">Đang ghi âm…</span>
      </div>
      <button type="button" onClick={onSend} disabled={sending} aria-label="Gửi tin nhắn thoại" className="inline-flex size-11 flex-none items-center justify-center rounded-full text-primary active:bg-primary/10 md:size-10 md:hover:bg-primary/10">
        <Send size={22} />
      </button>
    </div>
  );
}
