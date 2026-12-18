'use client';

import { useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Button, ConfirmDelete } from '@/components-remake';
import { APEX_BATCH_SKIP_REASON_MAP, APEX_UNDO_LABEL } from '@/config/assistant';
import { useUndoApexBatch } from '@/hooks/use-apex-batch';
import { useCan } from '@/hooks/use-can';
import type { ApexBatchUndoResult } from '@/types';

interface ButtonProps {
  projectId: number;
  batchId: string;
  /** Tên dự án để người bấm biết đang xóa ở đâu */
  projectName?: string;
  onDone: (batchId: string, result: ApexBatchUndoResult) => void;
}

/** Nút hoàn tác một loạt: hỏi lại một lần vì là xóa; ẩn khi không có quyền xóa cửa */
export function ApexUndoButton({ projectId, batchId, projectName, onDone }: ButtonProps) {
  const { can } = useCan();
  const [confirming, setConfirming] = useState(false);
  const undo = useUndoApexBatch(projectId, onDone);
  if (!can('project_door_position:delete')) return null;

  return (
    <>
      <Button variant="outline" icon={<Undo2 size={14} />} loading={undo.isPending} onClick={() => setConfirming(true)}>
        {APEX_UNDO_LABEL}
      </Button>
      <ConfirmDelete
        isOpen={confirming}
        title="Hoàn tác loạt cửa"
        confirmLabel="Xóa loạt cửa"
        pending={undo.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => undo.mutate(batchId, { onSettled: () => setConfirming(false) })}
      >
        Xóa các cửa APEX vừa tạo {projectName ? <>trong dự án <strong>{projectName}</strong></> : 'trong dự án này'} mà chưa ai sửa. Cửa đã sửa
        hoặc đã vào hợp đồng, lệnh sản xuất, đơn kính được giữ lại.
      </ConfirmDelete>
    </>
  );
}

/** Kết quả hoàn tác: cửa đã xóa và cửa bị giữ lại kèm lý do */
export function ApexUndoSummary({ result }: { result: ApexBatchUndoResult }) {
  return (
    <div role="status" className="flex flex-col gap-1 text-sm text-slate-700">
      <p className="[overflow-wrap:anywhere]">
        {result.deletedCodes.length
          ? `Đã xóa ${result.deletedCodes.length} cửa: ${result.deletedCodes.join(', ')}.`
          : 'Không xóa được cửa nào.'}
      </p>
      {result.skipped.length > 0 && (
        <ul className="flex max-h-40 flex-col gap-0.5 overflow-y-auto text-amber-800">
          {result.skipped.map((door) => (
            <li key={door.code}>
              Giữ lại {door.code}: {APEX_BATCH_SKIP_REASON_MAP[door.reason] ?? door.reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
