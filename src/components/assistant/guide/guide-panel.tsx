'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Minus } from 'lucide-react';
import { Button, IconAction } from '@/components-remake';
import { ASSISTANT_NAME } from '@/config/assistant';
import { useGuideStore, type GuideBubble, type GuideStatus } from '@/stores/useGuideStore';
import { cn } from '@/utils/cn';
import { ApexBadge, ApexMark } from '../apex-mark';

const WIDTH = 360;
const HALTED_NOTE: Record<Exclude<GuideStatus, 'running'>, string> = {
  paused: 'Đang tạm dừng',
  missing: 'Không thấy mục này trên màn hình của bạn',
};

interface Props {
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  /** Cuộc trò chuyện hiện tại (tin nhắn và ô soạn) */
  children: ReactNode;
}

/** Nằm ở nửa màn hình (trên hoặc dưới) còn trống nhiều hơn khi bong bóng cùng cột với khung */
function placeOf(bubble: GuideBubble | null, inForm: boolean) {
  if (!inForm || !bubble || bubble.left > WIDTH + 16) return { top: false, maxHeight: 560 };
  const above = bubble.top - 16;
  const below = window.innerHeight - bubble.bottom - 16;
  return { top: above > below, maxHeight: Math.min(560, Math.max(280, above, below)) };
}

// Thanh thu gọn và khung chat nhỏ trong lúc được hướng dẫn: không lớp phủ, không vào ngăn xếp `layers.ts`
export function GuidePanel({ expanded, onExpand, onCollapse, children }: Props) {
  const tour = useGuideStore((s) => s.tour);
  const step = useGuideStore((s) => s.step);
  const status = useGuideStore((s) => s.status);
  const bubble = useGuideStore((s) => s.bubble);
  const restart = useGuideStore((s) => s.restart);
  const stop = useGuideStore((s) => s.stop);
  if (!tour) return null;

  const running = status === 'running';
  // Từ bước thứ hai drawer biểu mẫu nằm bên phải: khung sang góc trái và không lấn vào drawer
  const inForm = running && step > 0;
  const { top, maxHeight } = placeOf(bubble, inForm);

  return createPortal(
    <div
      data-scroll-isolated
      role="complementary"
      aria-label={`Hướng dẫn của ${ASSISTANT_NAME}`}
      onKeyDown={(e) => {
        // Esc trong khung không đóng drawer biểu mẫu; đang mở menu chọn thì để menu nhận và tự đóng
        if (e.key === 'Escape' && !e.currentTarget.querySelector('[aria-haspopup="listbox"][aria-expanded="true"]')) e.stopPropagation();
      }}
      style={{
        maxHeight: `min(${maxHeight}px, calc(100dvh - 1rem))`,
        height: expanded ? '100%' : undefined,
        width: inForm ? `min(${WIDTH}px, calc(100vw - var(--rm-drawer-w, 440px) - 1.5rem))` : WIDTH,
      }}
      className={cn(
        'fixed z-[55] hidden min-w-60 flex-col overflow-hidden rounded-block border border-slate-200 bg-white font-body shadow-2xl md:flex print:hidden',
        inForm ? 'left-2' : 'right-2',
        top ? 'top-2' : 'bottom-2',
      )}
    >
      {expanded && (
        <header className="flex flex-none items-center gap-1 border-b border-slate-200 py-1 pl-3 pr-2">
          <span className="min-w-0 flex-1">
            <ApexBadge />
          </span>
          <IconAction label="Thu gọn" onClick={onCollapse}>
            <Minus size={18} />
          </IconAction>
        </header>
      )}
      <div className={cn('flex flex-none flex-col gap-2 px-3 py-2', expanded && 'border-b border-slate-200')}>
        <div className="flex items-start gap-2">
          {!expanded && <ApexMark />}
          <div className="min-w-0 flex-1" role="status">
            <p className="truncate text-sm font-medium text-slate-900">{tour.title}</p>
            <p className={cn('text-xs tabular-nums', status === 'missing' ? 'text-red-600' : 'text-slate-500')}>
              {status === 'running' ? `Bước ${step + 1}/${tour.steps.length}` : HALTED_NOTE[status]}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={stop}>
            Thoát
          </Button>
          {!running && (
            <Button variant="outline" onClick={restart}>
              Làm lại từ đầu
            </Button>
          )}
          {!expanded && <Button onClick={onExpand}>{`Hỏi ${ASSISTANT_NAME}`}</Button>}
        </div>
      </div>
      {expanded && children}
    </div>,
    document.body,
  );
}
