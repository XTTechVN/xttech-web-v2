'use client';

import React from 'react';
import { PROJECT_STATUS_OPTIONS } from '@/config/project';

export interface OverheadStatusExclusionProps {
  selected: string[];
  disabled: boolean;
  onToggle: (status: string) => void;
}

/** Chọn nhiều trạng thái công trình không nhận phân bổ chi phí chung */
export function OverheadStatusExclusion({ selected, disabled, onToggle }: OverheadStatusExclusionProps) {
  return (
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Trạng thái công trình bị loại khỏi phân bổ">
      {PROJECT_STATUS_OPTIONS.map((o) => (
        <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 text-sm text-slate-700 hover:bg-slate-50 md:min-h-10">
          <input
            type="checkbox"
            className="size-5 shrink-0 cursor-pointer accent-primary"
            checked={selected.includes(o.value)}
            disabled={disabled}
            onChange={() => onToggle(o.value)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
