import { cn } from '@/utils/cn';
import { qualityText, type CallQuality } from '@/utils/chat-call-stats';

const BAR_HEIGHT = ['h-1.5', 'h-2.5', 'h-3.5'] as const;

/** Ba vạch sóng như điện thoại: tốt = 3 vạch xanh, trung bình = 2 vạch vàng, yếu/mất = 1 vạch đỏ. `onDark`: đặt trên nền tối */
export function SignalBars({ quality, onDark }: { quality: CallQuality; onDark?: boolean }) {
  const { level } = quality;
  const text = qualityText(level);
  const detail = quality.rttMs != null ? `${text} · ${quality.rttMs}ms, mất ${quality.lossPct}%` : text;
  const tone = level === 3 ? 'bg-emerald-500' : level === 2 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <span role="img" aria-label={text} title={detail} className="inline-flex items-end gap-0.5">
      {BAR_HEIGHT.map((h, i) => (
        <span key={h} className={cn('w-1 rounded-sm', h, i < Math.max(level, 1) ? tone : onDark ? 'bg-white/30' : 'bg-slate-300')} />
      ))}
    </span>
  );
}
