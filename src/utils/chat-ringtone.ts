import { NativeCall } from '@/utils/native-call';

// Âm báo cuộc gọi tạo bằng Web Audio (không cần tệp âm thanh). Trình duyệt có thể chặn tới khi người dùng chạm vào trang:
// khi đó im lặng.
// - Chuông cuộc gọi đến khi app đang mở: app Android dùng chuông hệ thống + rung (plugin NativeCall, giống thông báo khi app
//   tắt); web, iOS, APK cũ chưa có hàm native: tiếng bíp.
// - Tiếng chờ "tút… tút…" của người gọi trong lúc đợi bắt máy: chuẩn tổng đài Việt Nam (ITU-T E.180), 425 Hz, 1 giây kêu / 4 giây nghỉ.

interface TonePattern {
  frequency: number;
  /** Thời điểm bắt đầu (giây, tính từ đầu chu kỳ) của từng tiếng trong một chu kỳ */
  offsets: number[];
  /** Độ dài mỗi tiếng (giây) */
  duration: number;
  /** Độ dài một chu kỳ (ms) */
  periodMs: number;
  volume: number;
  /** true: giữ đều rồi tắt (tiếng chờ); false: ngân rồi nhỏ dần (tiếng bíp chuông) */
  sustain: boolean;
}

const RINGTONE: TonePattern = { frequency: 440, offsets: [0, 0.7], duration: 0.5, periodMs: 3000, volume: 0.15, sustain: false };
const RINGBACK: TonePattern = { frequency: 425, offsets: [0], duration: 1, periodMs: 5000, volume: 0.12, sustain: true };

const playTone = (ctx: AudioContext, at: number, pattern: TonePattern) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = pattern.frequency;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(pattern.volume, at + 0.05);
  if (pattern.sustain) gain.gain.setValueAtTime(pattern.volume, at + pattern.duration - 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + pattern.duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + pattern.duration + 0.05);
};

/** Một âm báo lặp theo chu kỳ; start khi đang phát thì phát lại từ đầu, stop gọi nhiều lần an toàn */
const createWebTone = (pattern: TonePattern) => {
  let context: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    void context?.close().catch(() => undefined);
    context = null;
  };

  const start = () => {
    stop();
    try {
      const ctx = new AudioContext();
      context = ctx;
      const cycle = () => {
        if (context !== ctx) return;
        void ctx.resume();
        pattern.offsets.forEach((offset) => playTone(ctx, ctx.currentTime + offset, pattern));
      };
      cycle();
      timer = setInterval(cycle, pattern.periodMs);
    } catch {
      context = null;
    }
  };

  return { start, stop };
};

const webRingtone = createWebTone(RINGTONE);
const ringback = createWebTone(RINGBACK);

/** Tăng mỗi lần bắt đầu/dừng: kết quả native về muộn của lượt cũ không được bật chuông web */
let generation = 0;

export const startRingtone = () => {
  stopRingtone();
  const current = generation;
  if (!NativeCall.isSupported()) {
    webRingtone.start();
    return;
  }
  void NativeCall.startRinging().then((handled) => {
    if (!handled && current === generation) webRingtone.start();
  });
};

export const stopRingtone = () => {
  generation += 1;
  webRingtone.stop();
  void NativeCall.stopRinging();
};

/** Người gọi đang đợi bắt máy: tiếng "tút… tút…" (chỉ Web Audio, mọi nền tảng) */
export const startRingback = ringback.start;
export const stopRingback = ringback.stop;
