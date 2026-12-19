'use client';

import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button, IconAction } from '@/components-remake';
import { ApexUndoButton, ApexUndoSummary } from '@/components/assistant';
import { APEX_REVIEW_LABEL, APEX_UNREVIEWED_LABEL } from '@/config/assistant';
import { useReviewApexBatch } from '@/hooks/use-apex-batch';
import { useCan } from '@/hooks/use-can';
import type { ApexBatchUndoResult, ProjectDoorPosition } from '@/types';

interface Props {
  projectId: number;
  /** Mọi cửa của dự án: loạt không phụ thuộc tầng đang lọc */
  positions: ProjectDoorPosition[];
}

/** Mỗi loạt APEX tạo còn chưa kiểm là một dải; người không chat cũng thấy, kiểm và hoàn tác được */
export function PositionApexBanner({ projectId, positions }: Props) {
  const { can } = useCan();
  const review = useReviewApexBatch(projectId);
  // Giữ ở đây vì dải của loạt biến mất sau khi tải lại danh sách
  const [undone, setUndone] = useState<ApexBatchUndoResult | null>(null);

  const batches = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const { apexBatchId, code } of positions) {
      if (!apexBatchId) continue;
      const codes = map.get(apexBatchId);
      if (codes) codes.push(code);
      else map.set(apexBatchId, [code]);
    }
    return [...map];
  }, [positions]);

  if (!batches.length && !undone) return null;

  return (
    <div className="flex flex-col gap-2">
      {undone && (
        <div className="flex items-start gap-2 rounded-block border border-slate-200/80 bg-slate-50 px-3 py-2">
          <div className="min-w-0 flex-1">
            <ApexUndoSummary result={undone} />
          </div>
          <IconAction label="Đóng kết quả hoàn tác" onClick={() => setUndone(null)}>
            <X size={16} />
          </IconAction>
        </div>
      )}
      {batches.map(([batchId, codes]) => (
        <div key={batchId} className="flex flex-wrap items-center gap-2 rounded-block border border-violet-200 bg-violet-50 px-3 py-2">
          <p className="min-w-0 flex-1 basis-56 text-sm text-violet-900 [overflow-wrap:anywhere]">
            <span className="font-semibold">{APEX_UNREVIEWED_LABEL}:</span> <span className="tabular-nums">{codes.length}</span> cửa (
            {codes.join(', ')})
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {can('project_door_position:update') && (
              <Button
                icon={<Check size={14} />}
                loading={review.isPending && review.variables === batchId}
                disabled={review.isPending}
                onClick={() => review.mutate(batchId)}
              >
                {APEX_REVIEW_LABEL}
              </Button>
            )}
            <ApexUndoButton projectId={projectId} batchId={batchId} onDone={(_, result) => setUndone(result)} />
          </div>
        </div>
      ))}
    </div>
  );
}
