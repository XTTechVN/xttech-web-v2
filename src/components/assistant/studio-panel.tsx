'use client';

import type { ReactNode } from 'react';
import { Minus } from 'lucide-react';
import { IconAction } from '@/components-remake';
import { ASSISTANT_NAME } from '@/config/assistant';
import { ApexBadge } from './apex-mark';
import { FloatingPanel } from './floating-panel';

/** Khung chat APEX nổi trên Door Studio, cùng cuộc trò chuyện đang có */
export function StudioPanel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <FloatingPanel label={`${ASSISTANT_NAME} trong Studio`} className="bottom-2 left-2 right-2 flex h-[70dvh] md:left-auto md:w-90">
      <header className="flex flex-none items-center gap-1 border-b border-slate-200 py-1 pl-3 pr-2">
        <span className="min-w-0 flex-1">
          <ApexBadge />
        </span>
        <IconAction label="Thu gọn" onClick={onClose}>
          <Minus size={18} />
        </IconAction>
      </header>
      {children}
    </FloatingPanel>
  );
}
