// Đường sóng hình sin (khung 1440 × 120, một chu kỳ rưỡi) ghép từ 6 đoạn Bezier
const sineWave = (phase: number) => {
  const k = (2 * Math.PI * 1.5) / 1440;
  const step = 240;
  const y = (x: number) => 60 + 50 * Math.sin(k * x + phase);
  const slope = (x: number) => 50 * k * Math.cos(k * x + phase);
  const segments = Array.from({ length: 6 }, (_, i) => {
    const x0 = i * step;
    const x1 = x0 + step;
    const c1 = `${x0 + step / 3},${(y(x0) + (slope(x0) * step) / 3).toFixed(1)}`;
    const c2 = `${x1 - step / 3},${(y(x1) - (slope(x1) * step) / 3).toFixed(1)}`;
    return `C${c1} ${c2} ${x1},${y(x1).toFixed(1)}`;
  });
  return `M0,${y(0).toFixed(1)} ${segments.join(' ')}`;
};

// hai dạng lệch pha nhau để sóng trôi qua lại mà không bị phẳng ở giữa nhịp
export const WAVE = {
  top: [sineWave(0.2), sineWave(1.8)], // mép dưới của dải trên
  bottom: [sineWave(1.2), sineWave(2.8)], // mép trên của dải dưới
} as const;

export const PANEL_STOPS = ['#062c33', '#0f535c', '#216c6c', '#08353c'] as const;

// ánh sáng viền sóng: trắng, xanh ngọc, vàng; màu đầu trùng màu cuối để chạy vòng không bị giật
export const GLOW_STOPS = ['#ffffff', '#6ee7c8', '#d9fff4', '#ffd77a', '#fff3cf', '#67e8f9', '#ffffff'] as const;
