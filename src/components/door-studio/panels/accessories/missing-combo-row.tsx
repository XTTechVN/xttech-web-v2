'use client';

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface MissingComboRowProps {
  comboId: number;
  onRemove: () => void;
}

/** Combo đã chọn nhưng không còn trong danh mục: vẫn giữ trong thiết kế cho tới khi người dùng bỏ chọn */
export const MissingComboRow: React.FC<MissingComboRowProps> = ({ comboId, onRemove }) => (
  <div className="p-3 flex items-center justify-between gap-2 bg-amber-50/70 text-xs">
    <div className="flex items-start gap-2 min-w-0 flex-1">
      <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
      <div className="min-w-0">
        <div className="font-bold text-amber-900">Combo không còn trong danh mục (ID {comboId})</div>
        <div className="text-[11px] text-amber-800">Đừng bỏ chọn nếu đang chờ khôi phục.</div>
      </div>
    </div>
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Bỏ chọn combo ID ${comboId}`}
      className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 font-bold text-[11px] cursor-pointer transition-colors"
    >
      <X size={12} />
      <span>Bỏ chọn</span>
    </button>
  </div>
);
