'use client';

import type { AssistantStatus } from '@/types';
import { cn } from '@/utils/cn';

const RADIUS = 8;
const LENGTH = 2 * Math.PI * RADIUS;
const MIN_ARC = 0.06; // đã dùng ít vẫn thấy được một cung

// Vòng tròn hạn mức tin trong ngày: đầy dần theo số đã dùng; rê chuột hoặc chạm để xem số còn lại
export function QuotaRing({ limits }: { limits: AssistantStatus['limits'] }) {
  const { remainingToday, perDay, perMinute, minuteResetsInSeconds } = limits;
  const used = perDay > 0 ? Math.min(1, Math.max(0, 1 - remainingToday / perDay)) : 0;
  const waiting = minuteResetsInSeconds !== null;
  const tone = remainingToday <= 0 ? 'text-red-600' : waiting || remainingToday <= perDay * 0.1 ? 'text-amber-500' : 'text-primary';
  const label = `Còn ${remainingToday}/${perDay} tin hôm nay`;
  const waitNote = waiting ? `Đã đạt ${perMinute} tin/phút` : '';

  return (
    <div className="group relative flex-none">
      <button
        type="button"
        aria-label={waitNote ? `${label}. ${waitNote}` : label}
        className="flex size-11 cursor-default items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:size-8"
      >
        <svg viewBox="0 0 20 20" className="size-4.5 -rotate-90" aria-hidden>
          <circle cx="10" cy="10" r={RADIUS} fill="none" strokeWidth="2.5" className="stroke-slate-200" />
          {used > 0 && (
            <circle
              cx="10"
              cy="10"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={LENGTH}
              strokeDashoffset={LENGTH * (1 - Math.max(used, MIN_ARC))}
              className={cn('transition-[stroke-dashoffset] duration-300', tone)}
            />
          )}
        </svg>
      </button>
      {/* Neo theo mép phải của vòng: canh giữa thì chú thích lòi khỏi khung, sinh thanh cuộn ngang */}
      <span
        aria-hidden
        className="pointer-events-none invisible absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-right text-[11px] font-medium tabular-nums text-white opacity-0 shadow-md transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        {label}
        {waiting && (
          <>
            <span className="block">{waitNote},</span>
            <span className="block">hãy chờ một chút</span>
          </>
        )}
        <span className="absolute right-4.5 top-full border-4 border-transparent border-t-slate-900 md:right-3" />
      </span>
    </div>
  );
}
