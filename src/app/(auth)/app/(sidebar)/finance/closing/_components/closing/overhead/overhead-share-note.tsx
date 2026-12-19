'use client';

import React from 'react';
import { Tag } from '@/components-remake';
import { getProjectStageLabel } from '@/config/project';
import type { OverheadAllocationProjectShare } from '@/types';

/** Ô "Điều chỉnh": nhãn nhập tay, ghi chú, trạng thái công trình */
export function OverheadShareNote({ share }: { share: OverheadAllocationProjectShare }) {
  return (
    <div className="space-y-1">
      {share.isManual && <Tag tone="violet">Nhập tay</Tag>}
      {share.adjustmentNote ? (
        <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">{share.adjustmentNote}</p>
      ) : null}
      {share.projectStatus ? (
        <p className="text-xs text-slate-400">{getProjectStageLabel(share.projectStatus).label}</p>
      ) : null}
    </div>
  );
}
