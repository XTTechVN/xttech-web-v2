'use client';

import Link from 'next/link';
import { DoorOpen } from 'lucide-react';
import { Tag } from '@/components-remake';
import { APEX_BOM_MISSING_LABEL, APEX_DOOR_SKIP_REASON_MAP, APEX_NEEDS_REVIEW_LABEL } from '@/config/assistant';
import type { ApexBatchUndoResult, AssistantDoorBatchEntry } from '@/types';
import { ApexUndoButton, ApexUndoSummary } from './apex-undo';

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
    <div className="flex flex-col gap-2 rounded-block border border-slate-200/80 bg-white p-3">
      <div className="flex items-start gap-2">
        <DoorOpen size={18} className="mt-0.5 flex-none text-primary" aria-hidden />
        <div className="min-w-0">
          <p className="font-heading text-sm font-semibold text-slate-900">
            {hasDoors ? `Đã tạo ${batch.created.length} cửa` : 'Không tạo cửa nào'}
          </p>
          <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">
            Dự án {batch.projectCode}: {batch.projectName}
          </p>
        </div>
      </div>

      <ul className="flex max-h-56 flex-col divide-y divide-slate-100 overflow-y-auto">
        {batch.created.map((door) => (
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
      </ul>
      {toReview > 0 && <p className="text-xs text-amber-800">{toReview} cửa cần kiểm kỹ, hãy đối chiếu với bản vẽ.</p>}
      {missingBom > 0 && <p className="text-xs text-amber-800">{missingBom} cửa chưa tính được BOM, mở cửa để kiểm lại.</p>}

      {batch.skipped.length > 0 && (
        <div className="rounded-control bg-amber-50 px-2 py-1.5 text-sm">
          <p className="font-medium text-amber-900">Không tạo {batch.skipped.length} cửa</p>
          <ul className="max-h-40 overflow-y-auto">
            {batch.skipped.map((door, index) => (
              <li key={`${door.code}-${index}`} className="text-slate-700 [overflow-wrap:anywhere]">
                <span className="font-semibold">{door.code}</span>: {APEX_DOOR_SKIP_REASON_MAP[door.reason]}
              </li>
            ))}
          </ul>
        </div>
      )}

      {batch.undo && <ApexUndoSummary result={batch.undo} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/app/projects/${batch.projectId}?tab=positions`}
          onClick={onNavigate}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-2 md:min-h-10 md:hover:underline"
        >
          Mở dự án
        </Link>
        {hasDoors && !batch.undo && (
          <ApexUndoButton projectId={batch.projectId} batchId={batch.batchId} projectName={batch.projectName} onDone={onUndone} />
        )}
      </div>
    </div>
  );
}
