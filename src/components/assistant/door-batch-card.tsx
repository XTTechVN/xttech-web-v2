'use client';

import { Tag } from '@/components-remake';
import { APEX_BOM_MISSING_LABEL, APEX_DOOR_SKIP_REASON_MAP, APEX_NEEDS_REVIEW_LABEL } from '@/config/assistant';
import type { ApexBatchUndoResult, AssistantDoorBatchEntry } from '@/types';
import { ApexUndoButton, ApexUndoSummary } from './apex-undo';
import { DoorResultCard } from './door-result-card';

interface Props {
  batch: AssistantDoorBatchEntry;
  onUndone: (batchId: string, result: ApexBatchUndoResult) => void;
  /** Đóng khung trợ lý khi mở dự án */
  onNavigate: () => void;
}

/** Loạt cửa APEX đã ghi thẳng vào dự án: nêu rõ dự án để phát hiện ghi nhầm */
export function DoorBatchCard({ batch, onUndone, onNavigate }: Props) {
  const missingBom = batch.created.filter((door) => !door.bomOk).length;
  const toReview = batch.created.filter((door) => door.needsReview).length;
  const hasDoors = batch.created.length > 0;

  return (
    <DoorResultCard
      title={hasDoors ? `Đã tạo ${batch.created.length} cửa` : 'Không tạo cửa nào'}
      projectId={batch.projectId}
      projectCode={batch.projectCode}
      projectName={batch.projectName}
      onNavigate={onNavigate}
      rows={batch.created.map((door) => (
        <li key={door.id} className="flex flex-wrap items-center justify-between gap-x-2 py-1 text-sm">
          <span className="min-w-0 font-semibold text-slate-800 [overflow-wrap:anywhere]">{door.code}</span>
          <span className="text-xs tabular-nums text-slate-500">
            {door.floorName ? `${door.floorName}, ` : ''}
            {door.width} × {door.height} mm
          </span>
          {door.needsReview && <Tag tone="orange">{APEX_NEEDS_REVIEW_LABEL}</Tag>}
          {!door.bomOk && <Tag tone="amber">{APEX_BOM_MISSING_LABEL}</Tag>}
        </li>
      ))}
      skippedTitle={`Chưa tạo ${batch.skipped.length} cửa`}
      skippedRows={batch.skipped.map((door, index) => (
        <li key={`${door.code}-${index}`} className="text-slate-700 [overflow-wrap:anywhere]">
          <span className="font-semibold">{door.code}</span>: {APEX_DOOR_SKIP_REASON_MAP[door.reason]}
        </li>
      ))}
      action={
        hasDoors && !batch.undo ? (
          <ApexUndoButton projectId={batch.projectId} batchId={batch.batchId} projectName={batch.projectName} onDone={onUndone} />
        ) : null
      }
    >
      {toReview > 0 && <p className="text-xs text-amber-800">{toReview} cửa cần kiểm kỹ, hãy đối chiếu với bản vẽ.</p>}
      {missingBom > 0 && <p className="text-xs text-amber-800">{missingBom} cửa chưa tính được BOM, mở cửa để kiểm lại.</p>}
      {batch.undo && <ApexUndoSummary result={batch.undo} />}
    </DoorResultCard>
  );
}
