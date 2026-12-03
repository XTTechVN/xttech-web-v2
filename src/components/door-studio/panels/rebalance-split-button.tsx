'use client';

import React from 'react';
import { Loader2, Scale } from 'lucide-react';
import type { SceneCellNode } from '../studio-types';

/** Ô đã có đố (khung/cánh/ghép) để chia đều lại kính; cụm cánh (sash_pair) không thuộc diện này */
export const canRebalanceSplit = (cell?: SceneCellNode | null): boolean =>
  Boolean(
    cell?.splitDirection &&
      cell.children &&
      cell.children.length >= 2 &&
      (cell.splitType === 'mullion' || cell.splitType === 'coupling' || cell.splitType === 'sash_mullion')
  );

interface RebalanceSplitButtonProps {
  cell?: SceneCellNode | null;
  isBalancing?: boolean;
  onRebalance?: () => void;
}

/** Nút "Chia đều lại": cân kính các ô của đố đã có (kéo tay vẫn giữ nguyên cho tới khi bấm nút này) */
export const RebalanceSplitButton: React.FC<RebalanceSplitButtonProps> = ({ cell, isBalancing, onRebalance }) => {
  if (!onRebalance || !canRebalanceSplit(cell)) return null;
  return (
    <button
      type="button"
      onClick={onRebalance}
      disabled={isBalancing}
      title="Cân lại vị trí đố để kính các ô bằng nhau"
      className="w-full h-7 px-2 rounded-md border border-sky-300 bg-sky-50/60 hover:bg-sky-500 hover:text-white text-sky-700 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-[11px] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isBalancing ? <Loader2 size={11} className="animate-spin" /> : <Scale size={11} />}
      <span>{isBalancing ? 'Đang tính...' : 'Chia đều lại'}</span>
    </button>
  );
};
