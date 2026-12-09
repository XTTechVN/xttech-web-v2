/** Sóng âm của tin thoại: số cột và cách tính */
export const WAVE_BARS = 32;

/** Đỉnh biên độ của từng đoạn (0-100), tính ở máy người gửi rồi lưu trong tin (đã mã hóa). Không giải mã được thì trả undefined */
export async function voicePeaks(blob: Blob): Promise<number[] | undefined> {
  if (blob.size > 6 * 1024 * 1024) return undefined;
  try {
    const ctx = new AudioContext();
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    void ctx.close();
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / WAVE_BARS));
    const raw = Array.from({ length: WAVE_BARS }, (_, i) => {
      let max = 0;
      for (let j = i * step; j < Math.min(data.length, (i + 1) * step); j++) max = Math.max(max, Math.abs(data[j]));
      return max;
    });
    const top = Math.max(...raw, 0.0001);
    return raw.map((v) => Math.round((v / top) * 100));
  } catch {
    return undefined;
  }
}

/** Sóng giả ổn định theo mã tệp, dùng cho tin thoại cũ không có dữ liệu sóng */
export const fallbackPeaks = (seed: number): number[] => Array.from({ length: WAVE_BARS }, (_, i) => Math.round(30 + Math.abs(Math.sin(seed * 12.9898 + i * 1.7)) * 70));
