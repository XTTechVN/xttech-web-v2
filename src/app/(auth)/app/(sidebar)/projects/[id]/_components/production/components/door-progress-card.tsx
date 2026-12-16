'use client';

import React from 'react';
import { Check, ImageOff } from 'lucide-react';
import { DOOR_FULFILLMENT_TYPE_MAP } from '@/config';
import { cn } from '@/utils/cn';
import { resolvePositionVisual } from '@/utils';
import { highlightKey } from '@/utils/highlight-row';
import type { ProgressMatrixItem, ProjectDoorPosition } from '@/types';
import { DoorThumbnail } from '@/components';

interface DoorProgressCardProps {
  position: ProjectDoorPosition;
  matrixItem?: ProgressMatrixItem;
  isSelected: boolean;
  /** Cửa thuộc lệnh sản xuất mà người dùng chọn thiếu cửa khi lùi mốc (phải lùi cả lệnh). */
  isOrderConflict?: boolean;
  onToggle: (id: number) => void;
}

export function DoorProgressCard({
  position,
  matrixItem,
  isSelected,
  isOrderConflict = false,
  onToggle,
}: DoorProgressCardProps) {
  const isOutsourced = position.fulfillmentType === 'outsourced';
  const visual = resolvePositionVisual({
    visualMode: position.visualMode,
    customImagePath: position.customImagePath,
    catalogImagePath: position.supplierDoor?.imagePath ?? null,
    systemConfig: (position.systemConfig as Record<string, unknown> | undefined) ?? null,
  });
  const doorName = position.description || (position.doorType === 'window' ? 'Cửa sổ' : 'Cửa đi');
  const floorText = position.floor?.name || matrixItem?.floorName || 'Tầng 1';
  const orderCode = matrixItem?.productionOrderCode ?? null;
  const secondaryMeta = isOutsourced ? position.supplier?.name : position.color?.name;

  return (
    <div
      data-highlight-id={highlightKey('door_position', position.id)}
      onClick={() => onToggle(position.id)}
      className={cn(
        'group relative flex cursor-pointer select-none flex-col overflow-hidden rounded-block border bg-white text-left transition-all duration-200',
        isSelected
          ? cn(
              'border-primary bg-primary/[0.02] shadow-sm ring-2',
              isOrderConflict ? 'ring-red-400' : 'ring-primary/20',
            )
          : isOrderConflict
            ? 'border-red-400 bg-red-50/60 ring-2 ring-red-200'
            : 'border-slate-200/80 hover:border-primary/50 hover:shadow-md',
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="text-xs font-semibold tracking-tight text-slate-800" title={position.code}>
            {position.code}
          </span>
          {isOutsourced && (
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${DOOR_FULFILLMENT_TYPE_MAP.outsourced.badgeClass}`}
            >
              {DOOR_FULFILLMENT_TYPE_MAP.outsourced.shortLabel}
            </span>
          )}
          {orderCode && (
            <span
              className={cn(
                'shrink-0 truncate rounded border px-1.5 py-0.5 text-[9px] font-semibold tabular-nums',
                isOrderConflict
                  ? 'border-red-300 bg-red-100 text-red-700'
                  : 'border-primary/20 bg-primary/5 text-primary',
              )}
              title={
                isOrderConflict
                  ? `Cùng lệnh ${orderCode}: phải lùi cả lệnh`
                  : `Thuộc lệnh sản xuất ${orderCode}`
              }
            >
              {isOrderConflict ? `Cùng lệnh ${orderCode}` : orderCode}
            </span>
          )}
        </div>
        <div
          className={cn(
            'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
            isSelected
              ? 'border-primary bg-primary text-white'
              : 'border-slate-300 bg-white group-hover:border-primary/60',
          )}
        >
          {isSelected && <Check size={11} strokeWidth={3} />}
        </div>
      </div>

      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-slate-50/60 p-2">
        {visual.systemConfig ? (
          <div className="pointer-events-none h-full w-full p-1 transition-transform duration-300">
            <DoorThumbnail
              systemConfig={visual.systemConfig}
              hideDimensions={false}
              className="h-full w-full"
            />
          </div>
        ) : visual.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={visual.imageUrl}
            alt={doorName}
            className="max-h-full max-w-full object-contain transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-slate-300">
            <ImageOff size={24} />
            <span className="text-xs">Chưa có hình ảnh</span>
          </div>
        )}
      </div>

      <div className="space-y-1 border-t border-slate-100 p-2.5">
        <p className="truncate text-xs font-semibold text-slate-800" title={doorName}>
          {doorName}
        </p>

        <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>
            {position.width} × {position.height} mm
          </span>
          <span className="text-slate-400">{(position.areaM2 ?? 0).toFixed(2)} m²</span>
        </div>

        <div className="flex items-center justify-between pt-0.5 text-xs text-slate-400">
          <span className="truncate">{floorText}</span>
          {secondaryMeta && (
            <span className="max-w-[95px] truncate" title={secondaryMeta}>
              {secondaryMeta}
            </span>
          )}
        </div>

        {position.measureNote && (
          <p className="mt-1 text-xs text-slate-500 break-words leading-tight">
            <span className="font-medium text-slate-600">Ghi chú:</span> {position.measureNote}
          </p>
        )}
      </div>
    </div>
  );
}
