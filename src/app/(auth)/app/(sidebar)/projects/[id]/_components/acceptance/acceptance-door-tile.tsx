'use client';

import React from 'react';
import { ImageOff, XCircle } from 'lucide-react';
import { DoorThumbnail } from '@/components';
import { resolvePositionVisual } from '@/utils';
import { cn } from '@/utils/cn';
import type { AcceptanceItem, ProjectDoorPosition } from '@/types';

interface AcceptanceDoorTileProps {
  item: AcceptanceItem;
  /** Cửa tương ứng để lấy hình; chưa có (đang tải hoặc đã bị xóa) thì hiện khung trống. */
  position?: ProjectDoorPosition;
  isLoading?: boolean;
}

/** Ô cửa gọn: hình cửa phía trên, mã cửa phía dưới; cửa không đạt viền đỏ. Rê chuột xem tên, kích thước, ghi chú. */
export function AcceptanceDoorTile({ item, position, isLoading }: AcceptanceDoorTileProps) {
  const isFailed = item.result === 'failed';
  const visual = position
    ? resolvePositionVisual({
        visualMode: position.visualMode,
        customImagePath: position.customImagePath,
        catalogImagePath: position.supplierDoor?.imagePath ?? null,
        systemConfig: (position.systemConfig as Record<string, unknown> | undefined) ?? null,
      })
    : null;
  const size = position ? `${position.width} × ${position.height} mm` : '';
  const tooltip = [item.positionCode, item.doorName, size, isFailed ? 'Không đạt' : 'Đạt', item.note]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      title={tooltip}
      className={cn(
        'flex w-20 flex-none flex-col overflow-hidden rounded-control border bg-white',
        isFailed ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200',
      )}
    >
      <div className="relative flex h-24 w-full items-center justify-center bg-slate-50 p-1">
        {visual?.systemConfig ? (
          <div className="pointer-events-none h-full w-full">
            <DoorThumbnail systemConfig={visual.systemConfig} hideDimensions className="h-full w-full" />
          </div>
        ) : visual?.imageUrl ? (
          <img src={visual.imageUrl} alt={item.doorName || item.positionCode} className="max-h-full max-w-full object-contain" />
        ) : isLoading ? (
          <div className="h-full w-full animate-pulse rounded bg-slate-100" aria-hidden />
        ) : (
          <ImageOff size={18} className="text-slate-300" aria-label="Chưa có hình" />
        )}
        {isFailed && <XCircle size={14} className="absolute right-0.5 top-0.5 rounded-full bg-white text-red-600" aria-label="Không đạt" />}
      </div>
      <div
        className={cn(
          'truncate border-t px-1 py-0.5 text-center font-mono text-xs font-semibold',
          isFailed ? 'border-red-100 bg-red-50 text-red-700' : 'border-slate-100 text-slate-800',
        )}
      >
        {item.positionCode}
      </div>
    </div>
  );
}
