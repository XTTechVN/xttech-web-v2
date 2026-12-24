'use client';

import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { AutoTimekeepingModal } from '@/components/auto-timekeeping-modal';
import { ChatButton } from '@/components/app-header';
import { useTodayPunch } from '@/hooks';
import { cn } from '@/utils/cn';
import { useHideOnScroll } from './use-hide-on-scroll';

interface Props {
  /** Nhận phần tử ở giữa thanh để AssistantLauncher gắn nút APEX vào */
  apexSlotRef: (el: HTMLDivElement | null) => void;
}

/** Cụm lối tắt nổi dưới đáy trên điện thoại: Chấm công, APEX (gờ nhô ở giữa), Tin nhắn */
export function MobileBottomNav({ apexSlotRef }: Props) {
  const [isPunchOpen, setIsPunchOpen] = useState(false);
  const hidden = useHideOnScroll();
  const { isCurrentlyWorking, canPunch, hasCheckedInToday, isSuccess, refreshAfterPunch } = useTodayPunch();

  // Xanh: đang trong ca; vàng: chưa vào ca; đã tan ca thì không chấm
  const shiftState = !isSuccess ? null : isCurrentlyWorking ? 'working' : hasCheckedInToday ? null : 'missing';
  const punchLabel = shiftState === 'working' ? 'Chấm công, đang trong ca' : shiftState === 'missing' ? 'Chấm công, chưa vào ca' : 'Chấm công';

  // Ngăn kéo chấm công nằm ngoài <nav>: translate của cụm sẽ làm lệch phần tử `fixed` bên trong
  return (
    <>
      <nav
        data-bottom-nav
        aria-label="Lối tắt"
        className={cn(
          // Không đặt filter / drop-shadow ở đây: sẽ làm mất kính mờ của các lớp con
          'group/nav absolute bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-20 w-64 -translate-x-1/2 font-body transition-[translate] duration-300 ease-out focus-within:translate-y-0 motion-reduce:transition-none print:hidden',
          hidden && 'translate-y-32',
        )}
      >
        {/* Gờ nhô ôm nút APEX, chỉ hiện khi có nút */}
        <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 hidden h-[26px] w-[120px] -translate-x-1/2 bg-white/78 backdrop-blur-lg [clip-path:path('M0_26C24_26_24_0_60_0S96_26_120_26Z')] group-has-[[data-apex]]/nav:block" />
        <div className="grid h-16 grid-cols-3 rounded-full border border-white/60 bg-white/78 px-2 shadow-[0_6px_20px_rgb(15_23_42/0.18)] backdrop-blur-lg">
          <div className="flex justify-center">
            {canPunch && (
              <button type="button" aria-label={punchLabel} onClick={() => setIsPunchOpen(true)} className="group/item flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1 text-slate-600 active:text-primary">
                <span className="dock-pop relative">
                  <CalendarCheck size={22} className="group-active/item:fill-primary/20" />
                  {shiftState === 'missing' && <span aria-hidden className="absolute -right-1 -top-1 size-2.5 animate-ping rounded-full bg-amber-400 motion-reduce:hidden" />}
                  {shiftState && <span aria-hidden className={cn('absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-white', shiftState === 'working' ? 'bg-emerald-500' : 'bg-amber-500')} />}
                </span>
                <span className="text-xs font-medium">Chấm công</span>
              </button>
            )}
          </div>
          <div ref={apexSlotRef} className="relative" />
          <div className="flex justify-center">
            <ChatButton variant="nav" />
          </div>
        </div>
      </nav>
      <AutoTimekeepingModal
        open={isPunchOpen}
        onClose={() => setIsPunchOpen(false)}
        onSuccess={() => {
          setIsPunchOpen(false);
          refreshAfterPunch();
        }}
        hasCheckedIn={isCurrentlyWorking}
      />
    </>
  );
}
