import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { MODULE_TOUR_TEXT as TEXT } from '@/config/module-tour';
import { cn } from '@/utils';

interface TourToolbarProps {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

const BUTTON =
  'flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 md:h-9';

// Đầu bảng: số bước bên trái, Trước / Tiếp / Bỏ qua ở góc phải
export function TourToolbar({ index, total, onPrev, onNext, onClose }: TourToolbarProps) {
  const isLast = index === total - 1;
  return (
    <div className="flex flex-none flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/15 px-4 py-3 md:px-5">
      <div className="flex items-center gap-3">
        <p className="text-xs font-bold tracking-wide uppercase">
          {TEXT.eyebrow} <span className="ml-1 tabular-nums">• {TEXT.step(index + 1, total)}</span>
        </p>
        <div aria-hidden className="hidden items-center gap-1.5 lg:flex">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn('size-1.5 rounded-full transition-colors duration-300', i === index ? 'bg-amber-300' : 'bg-white/35')} />
          ))}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={index === 0}
          className={cn(BUTTON, 'border border-white/30 bg-white/10 enabled:hover:bg-white/20')}
        >
          <ArrowLeft size={16} aria-hidden />
          {TEXT.prev}
        </button>
        <button
          type="button"
          onClick={onNext}
          className={cn(
            BUTTON,
            'bg-gradient-to-r from-amber-300 to-teal-300 text-slate-900 shadow-[0_0_18px_rgba(252,211,77,0.4)] hover:brightness-110',
          )}
        >
          {isLast ? TEXT.finish : TEXT.next}
          {isLast ? <Check size={16} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
        </button>
        <button type="button" aria-label={TEXT.skip} title={TEXT.skip} onClick={onClose} className={cn(BUTTON, 'w-10 px-0 hover:bg-white/15 md:w-9')}>
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
