// Chuông cuộc gọi tạo bằng Web Audio (không cần tệp âm thanh). Trình duyệt có thể chặn tới khi người dùng chạm vào trang: khi đó im lặng.
let context: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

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

export const startRingtone = () => {
  stopRingtone();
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

export const stopRingtone = () => {
  clearInterval(timer);
  timer = undefined;
  void context?.close().catch(() => undefined);
  context = null;
};
