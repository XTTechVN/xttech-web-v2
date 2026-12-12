'use client';

import { ChevronRight, MousePointerClick } from 'lucide-react';
import { useGuideStore } from '@/stores/useGuideStore';
import type { AssistantTour } from '@/types';

interface Props {
  tour: AssistantTour;
  /** Đóng khung chat trước khi chỉ trên màn hình */
  onStart: () => void;
}

// Dưới 768px chỉ ghi chú (câu trả lời vẫn nhắc tới thẻ): kịch bản chỉ làm cho màn hình máy tính
export function TourCard({ tour, onStart }: Props) {
  return (
    <>
      <p className="text-xs text-slate-500 md:hidden">Chỉ dẫn trên màn hình chỉ dùng được trên máy tính.</p>
      <button
        type="button"
        onClick={() => {
          onStart();
          useGuideStore.getState().start(tour);
        }}
        className="hidden w-full cursor-pointer items-center gap-3 rounded-block border border-primary/20 bg-primary/5 px-3 py-2 text-left outline-none transition hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40 md:flex"
      >
        <MousePointerClick size={18} className="flex-none text-primary" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-primary">Chỉ cho tôi trên màn hình</span>
          <span className="block truncate text-xs text-slate-600">
            {tour.title} · <span className="tabular-nums">{tour.steps.length}</span> bước
          </span>
        </span>
        <ChevronRight size={16} className="flex-none text-slate-400" aria-hidden />
      </button>
    </>
  );
}
