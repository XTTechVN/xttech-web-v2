'use client';

import { Tag } from '@/components-remake';
import { APEX_BOM_MISSING_LABEL, APEX_EDIT_SKIP_REASON_MAP, APEX_UNKNOWN_SKIP_REASON } from '@/config/assistant';
import type { ApexEditUndoResult, AssistantDoorEditEntry } from '@/types';
import { ApexEditUndoButton, ApexEditUndoSummary } from './apex-undo';
import { DoorResultCard } from './door-result-card';

interface Props {
  edit: AssistantDoorEditEntry;
  onUndone: (editId: string, result: ApexEditUndoResult) => void;
  /** Đóng khung trợ lý khi mở dự án */
  onNavigate: () => void;
}

/** Các cửa đã lưu mà APEX vừa sửa thẳng */
export function DoorEditCard({ edit, onUndone, onNavigate }: Props) {
  const count = edit.edited.length;
  const missingBom = edit.edited.filter((door) => !door.bomOk).length;

  return (
    <DoorResultCard
      title={count ? `Đã sửa ${count} cửa` : 'Không sửa cửa nào'}
      projectId={edit.projectId}
      projectCode={edit.projectCode}
      projectName={edit.projectName}
      onNavigate={onNavigate}
      rows={edit.edited.map((door) => (
        <li key={door.id} className="flex flex-col py-1 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <span className="min-w-0 font-semibold text-slate-800 [overflow-wrap:anywhere]">{door.code}</span>
            <span className="text-xs tabular-nums text-slate-500">
              {door.width} × {door.height} mm
            </span>
            {!door.bomOk && <Tag tone="amber">{APEX_BOM_MISSING_LABEL}</Tag>}
          </div>
          {door.changes.length > 0 && <p className="text-xs text-slate-600 [overflow-wrap:anywhere]">{door.changes.join('; ')}</p>}
        </li>
      ))}
      skippedTitle={`Chưa sửa ${edit.skipped.length} cửa`}
      skippedRows={edit.skipped.map((door, index) => (
        <li key={`${door.code}-${index}`} className="text-slate-700 [overflow-wrap:anywhere]">
          <span className="font-semibold">{door.code}</span>: {APEX_EDIT_SKIP_REASON_MAP[door.reason] ?? APEX_UNKNOWN_SKIP_REASON}
          {door.message ? `. ${door.message}` : ''}
        </li>
      ))}
      action={
        edit.canUndo && count > 0 && !edit.undo ? (
          <ApexEditUndoButton projectId={edit.projectId} editId={edit.editId} onDone={onUndone} />
        ) : null
      }
    >
      {missingBom > 0 && <p className="text-xs text-amber-800">{missingBom} cửa chưa tính được BOM, mở cửa để kiểm lại.</p>}
      {edit.undo && <ApexEditUndoSummary result={edit.undo} />}
    </DoorResultCard>
  );
}
