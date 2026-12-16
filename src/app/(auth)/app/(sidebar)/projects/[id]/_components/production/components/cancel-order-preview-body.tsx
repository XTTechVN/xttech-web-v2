'use client';

import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import type { CancelOrderPreview } from '@/types';
import { formatProductionDate, PROGRESS_STEP_LABEL } from '../utils';

interface CancelOrderPreviewBodyProps {
  preview: CancelOrderPreview;
}

/** Nội dung xem trước hủy lệnh: cửa sẽ lùi, cảnh báo phiếu xuất kho, lý do bị chặn. */
export function CancelOrderPreviewBody({ preview }: CancelOrderPreviewBodyProps) {
  const activeDoors = preview.doors.filter((d) => d.itemStatus !== 'cancelled');
  const receipts = preview.approvedExportReceipts;

  return (
    <div className="space-y-3">
      {preview.blockedReason && (
        <div className="flex items-start gap-2 rounded-control border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertTriangle size={14} className="mt-px shrink-0" />
          <span>{preview.blockedReason}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-700">
          Các cửa sẽ lùi về &quot;{PROGRESS_STEP_LABEL.surveyed}&quot; ({activeDoors.length})
        </p>
        {activeDoors.length === 0 ? (
          <p className="rounded-control border border-dashed border-slate-200 py-3 text-center text-xs text-slate-400">
            Lệnh không còn cửa nào đang hiệu lực.
          </p>
        ) : (
          <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-control border border-slate-200">
            {activeDoors.map((door) => (
              <li key={door.positionId} className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs">
                <span className="min-w-0 truncate">
                  <span className="font-semibold tabular-nums text-slate-800">{door.positionCode}</span>
                  <span className="text-slate-500"> · {door.doorName}</span>
                </span>
                <span className="shrink-0 text-slate-500">
                  {PROGRESS_STEP_LABEL[door.progressStatus]} ➔{' '}
                  <span className="font-medium text-slate-700">{PROGRESS_STEP_LABEL.surveyed}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-1.5 rounded-control border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
        <p className="flex items-center gap-1.5 font-semibold">
          <Info size={14} className="shrink-0" /> Vật tư và kho
        </p>
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          {preview.approvedExportReceiptCount > 0 && (
            <li>
              Có {preview.approvedExportReceiptCount} phiếu xuất kho đã duyệt
              {receipts && receipts.length > 0
                ? `: ${receipts
                    .map((r) => `${r.code}${r.approvedAt ? ` (${formatProductionDate(r.approvedAt)})` : ''}`)
                    .join(', ')}`
                : ''}
              . Vật tư <strong>chưa tự trả về kho</strong>; việc nhập lại là thao tác riêng, dùng nút
              &quot;Nhập lại kho&quot; ở phiếu xuất kho.
            </li>
          )}
          <li>Đề-xê đã trả về kho thì vẫn nằm trong kho. Kế hoạch cắt của lệnh sẽ bị hủy.</li>
          <li>
            {preview.draftReceiptCount > 0
              ? `${preview.draftReceiptCount} phiếu xuất kho nháp sẽ tự hủy và nhả giữ chỗ.`
              : 'Không có phiếu xuất kho nháp cần hủy.'}
          </li>
        </ul>
      </div>
    </div>
  );
}
