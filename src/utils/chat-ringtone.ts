import { NativeCall } from '@/utils/native-call';

// Chuông cuộc gọi đến khi app đang mở.
// App Android: chuông hệ thống + rung theo chế độ của máy (plugin NativeCall, giống thông báo khi app tắt).
// Web, iOS, APK cũ chưa có hàm native: tiếng bíp tạo bằng Web Audio (không cần tệp âm thanh). Trình duyệt có thể chặn
// tới khi người dùng chạm vào trang: khi đó im lặng.
let context: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
/** Tăng mỗi lần bắt đầu/dừng: kết quả native về muộn của lượt cũ không được bật chuông web */
let generation = 0;

const beep = (ctx: AudioContext, at: number) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 440;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.15, at + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + 0.55);
};

const startWebRingtone = () => {
  try {
    context = new AudioContext();
    const ring = () => {
      if (!context) return;
      void context.resume();
      beep(context, context.currentTime);
      beep(context, context.currentTime + 0.7);
    };
    ring();
    timer = setInterval(ring, 3000);
  } catch {
    context = null;
  }
};

const stopWebRingtone = () => {
  clearInterval(timer);
  timer = undefined;
  void context?.close().catch(() => undefined);
  context = null;
};

export const startRingtone = () => {
  stopRingtone();
  const current = generation;
  if (!NativeCall.isSupported()) {
    startWebRingtone();
    return;
  }
  void NativeCall.startRinging().then((handled) => {
    if (!handled && current === generation) startWebRingtone();
  });
};

export const stopRingtone = () => {
  generation += 1;
  stopWebRingtone();
  void NativeCall.stopRinging();
};
