'use client';

import React from 'react';
import type { FootGapController } from '../hooks/use-foot-gap';

interface CellFootGapSectionProps {
  footGap: FootGapController;
  /** Ô đang chọn đang để trống */
  isFootGap: boolean;
}

const BUTTON_CLASS = 'w-full py-2 px-2 rounded-md border font-semibold text-xs transition-colors cursor-pointer';
const PRIMARY_BUTTON_CLASS = `${BUTTON_CLASS} bg-primary border-primary text-white hover:bg-primary/90`;
const OUTLINE_BUTTON_CLASS = `${BUTTON_CLASS} bg-white border-primary/30 text-primary hover:bg-primary/10`;
const REMOVE_BUTTON_CLASS = `${BUTTON_CLASS} bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100`;

/** Thêm đố hở chân cho ô fix sát sàn, hoặc lắp kính lại / bỏ đố với ô đang để trống */
export const CellFootGapSection: React.FC<CellFootGapSectionProps> = ({ footGap, isFootGap }) => {
  const { canAdd, canConvert, limits } = footGap;
  if (!isFootGap && !canAdd) return null;

  return (
    <div className="space-y-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
      <div className="font-semibold text-slate-800 text-xs">{isFootGap ? 'Hở chân (để trống)' : 'Hở chân'}</div>

      {isFootGap ? (
        <>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Ô này không lắp kính và nẹp. Gõ số ở ô chiều cao phía trên hoặc kéo đố trên bản vẽ.
          </p>
          {limits && (
            <p className="text-[11px] text-slate-600 leading-relaxed tabular-nums">
              Chỉnh được từ {limits.minMm} đến {limits.maxMm} mm.
              {limits.count > 1 && ` ${limits.count} ô hở chân đổi chiều cao cùng nhau.`}
            </p>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={footGap.onRestoreGlass} className={OUTLINE_BUTTON_CLASS}>
              Lắp kính lại
            </button>
            <button type="button" onClick={footGap.onRemove} className={REMOVE_BUTTON_CLASS}>
              Bỏ đố hở chân
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Phần dưới đố để trống, không lắp kính. Khung đứng và đố đứng chạy xuống sàn.
          </p>
          {limits && (
            <p className="text-[11px] text-slate-600 leading-relaxed tabular-nums">
              Sẽ cao bằng phần hở chân đang có ({limits.heightMm} mm).
            </p>
          )}
          <div className="space-y-1.5">
            {canConvert && (
              <button type="button" onClick={footGap.onConvert} className={PRIMARY_BUTTON_CLASS}>
                Để trống ô này (hở chân)
              </button>
            )}
            <button
              type="button"
              onClick={footGap.onAdd}
              className={canConvert ? OUTLINE_BUTTON_CLASS : PRIMARY_BUTTON_CLASS}
            >
              Thêm đố hở chân
            </button>
          </div>
        </>
      )}
    </div>
  );
};
