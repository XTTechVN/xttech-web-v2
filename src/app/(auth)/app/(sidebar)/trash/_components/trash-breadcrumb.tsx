'use client';

import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { TrashBreadcrumbNode } from '../_utils/trash-helpers';

interface Props {
  trail: TrashBreadcrumbNode[];
  onGoRoot: () => void;
  onGoTo: (id: number) => void;
  onBack: () => void;
}

const LINK = 'cursor-pointer rounded-control px-1.5 py-1 text-slate-600 active:bg-slate-100 md:hover:bg-slate-100';

// Đường dẫn thư mục đang xem trong thùng rác: Thùng rác > thư mục cha > thư mục hiện tại
export function TrashBreadcrumb({ trail, onGoRoot, onGoTo, onBack }: Props) {
  if (trail.length === 0) return null;
  return (
    <nav aria-label="Đường dẫn thư mục" className="mb-3 flex items-center gap-1 text-sm">
      <button
        type="button"
        aria-label="Lên thư mục cha"
        onClick={onBack}
        className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-control border border-slate-200 text-slate-700 active:bg-slate-50 md:size-9 md:hover:bg-slate-50"
      >
        <ArrowLeft size={16} aria-hidden="true" />
      </button>
      <ol className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
        <li>
          <button type="button" onClick={onGoRoot} className={LINK}>
            Thùng rác
          </button>
        </li>
        {trail.map((n, idx) => (
          <li key={n.id} className="flex items-center gap-0.5">
            <ChevronRight size={14} aria-hidden="true" className="flex-none text-slate-400" />
            {idx === trail.length - 1 ? (
              <span aria-current="page" className="px-1.5 py-1 font-semibold text-slate-900">
                {n.name}
              </span>
            ) : (
              <button type="button" onClick={() => onGoTo(n.id)} className={LINK}>
                {n.name}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
