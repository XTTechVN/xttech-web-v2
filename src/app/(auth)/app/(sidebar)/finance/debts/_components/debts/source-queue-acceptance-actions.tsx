import React from 'react';
import { EyeOff, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button, IconAction } from '@/components-remake';
import type { SourceQueueItem } from '@/types';

interface AcceptanceActionsProps {
  item: SourceQueueItem;
  busy: boolean;
  canCreate: boolean;
  canSkip: boolean;
  onConfigure: (item: SourceQueueItem) => void;
  onSkip: (item: SourceQueueItem) => void;
  onUnskip: (item: SourceQueueItem) => void;
}

// Biên bản nghiệm thu không có ghi nhanh: kế toán luôn phải soát số tiền trong ngăn nhập

export function AcceptanceRowActions({ item, busy, canCreate, canSkip, onConfigure, onSkip, onUnskip }: AcceptanceActionsProps) {
  return (
    <div className="flex justify-end">
      {item.skippedAt ? (
        canSkip && (
          <IconAction label="Bỏ đánh dấu" disabled={busy} onClick={() => onUnskip(item)}>
            <RotateCcw size={16} />
          </IconAction>
        )
      ) : (
        <>
          {canCreate && (
            <IconAction label="Soát & Nhập" onClick={() => onConfigure(item)}>
              <SlidersHorizontal size={16} />
            </IconAction>
          )}
          {canSkip && (
            <IconAction label="Bỏ qua, đã ghi tay" onClick={() => onSkip(item)}>
              <EyeOff size={16} />
            </IconAction>
          )}
        </>
      )}
    </div>
  );
}

export function AcceptanceCardActions({ item, busy, canCreate, canSkip, onConfigure, onSkip, onUnskip }: AcceptanceActionsProps) {
  if (item.skippedAt) {
    return canSkip ? (
      <Button variant="outline" icon={<RotateCcw size={16} />} loading={busy} onClick={() => onUnskip(item)}>
        Bỏ đánh dấu
      </Button>
    ) : null;
  }
  return (
    <>
      {canSkip && (
        <Button variant="outline" icon={<EyeOff size={16} />} onClick={() => onSkip(item)}>
          Bỏ qua, đã ghi tay
        </Button>
      )}
      {canCreate && (
        <Button icon={<SlidersHorizontal size={16} />} onClick={() => onConfigure(item)}>
          Soát & Nhập
        </Button>
      )}
    </>
  );
}
