'use client';

import { Trash2 } from 'lucide-react';
import { FINANCE_IMPORT_RESOLUTION_MAP } from '@/config/finance-excel-io';
import type { ImportDuplicate, ImportResolution } from '@/types';
import { cn } from '@/utils/cn';

interface Props {
  duplicate: ImportDuplicate;
  resolution: ImportResolution;
  /** `can('finance_voucher:update')`: thiếu thì khóa Ghi đè và Cập nhật trạng thái */
  canUpdate: boolean;
  /** Chỉ hóa đơn có "Chỉ cập nhật trạng thái" */
  allowUpdateStatus: boolean;
  /** Mô tả bản ghi đang có (nhãn + trạng thái đã dịch) */
  existingText: string;
  onChange: (resolution: ImportResolution) => void;
  onRemove: () => void;
}

const BTN =
  'inline-flex min-h-8 items-center gap-1 rounded-control border px-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50';

/** Chọn cách xử lý một dòng trùng: Xóa khỏi lô, Ghi đè, Chỉ cập nhật trạng thái */
export function ImportResolutionSelect({ duplicate, resolution, canUpdate, allowUpdateStatus, existingText, onChange, onRemove }: Props) {
  const overwriteOff = !canUpdate || !duplicate.canOverwrite;
  const statusOff = !canUpdate || !duplicate.canUpdateStatus;
  const toggle = (value: Exclude<ImportResolution, null>) => onChange(resolution === value ? null : value);
  const pick = (on: boolean) => (on ? 'border-primary bg-primary/10 text-primary' : 'border-slate-200 bg-white text-slate-700');
  return (
    <div className="space-y-1.5 rounded-control border border-blue-200 bg-blue-50/50 p-2">
      <p className="text-xs text-slate-700">{existingText}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className={cn(BTN, 'border-slate-200 bg-white text-slate-700')} onClick={onRemove}>
          <Trash2 size={12} aria-hidden />
          Xóa khỏi lô
        </button>
        <button
          type="button"
          className={cn(BTN, pick(resolution === 'overwrite'))}
          disabled={overwriteOff}
          aria-pressed={resolution === 'overwrite'}
          onClick={() => toggle('overwrite')}
        >
          {FINANCE_IMPORT_RESOLUTION_MAP.overwrite}
        </button>
        {allowUpdateStatus && (
          <button
            type="button"
            className={cn(BTN, pick(resolution === 'update_status'))}
            disabled={statusOff}
            aria-pressed={resolution === 'update_status'}
            onClick={() => toggle('update_status')}
          >
            {FINANCE_IMPORT_RESOLUTION_MAP.update_status}
          </button>
        )}
      </div>
      {!duplicate.canOverwrite && duplicate.blockedMessage && (
        <p className="text-xs text-amber-700">{`Không ghi đè được: ${duplicate.blockedMessage}`}</p>
      )}
      {!canUpdate && <p className="text-xs text-slate-500">Bạn không có quyền sửa chứng từ nên chỉ được xóa dòng khỏi lô.</p>}
    </div>
  );
}
