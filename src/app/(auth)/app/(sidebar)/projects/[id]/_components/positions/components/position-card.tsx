'use client';

import { useCan } from '@/hooks';

import React from 'react';
import { BadgeDollarSign, Copy, Edit, ImageOff, Layers, PenTool, QrCode, Ruler, Trash2 } from 'lucide-react';
import { Badge, DoorThumbnail } from '@/components';
import { APEX_NEEDS_REVIEW_LABEL, APEX_UNREVIEWED_LABEL } from '@/config/assistant';
import {
  DOOR_FULFILLMENT_TYPE_MAP,
  DOOR_STATUS_MAP,
  POSITION_COST_STATUS_MAP,
  POSITION_GROUP_LABELS,
} from '@/config';
import { Tag } from '@/components-remake';
import { useActivePriceCatalog } from '@/components/supplier-price';
import type { ProjectDoorPosition } from '@/types';
import { formatGroupCodes, resolvePositionVisual, summarizePositionGroup, type PositionGroup } from '@/utils';

interface PositionCardProps {
  /** Card = 1 cửa đơn hoặc N cửa cùng nhóm; nội dung dùng chung lấy từ cửa đại diện */
  group: PositionGroup;
  isDuplicating: boolean;
  onOpenStudio: (pos: ProjectDoorPosition) => void;
  onOpenSupplierQuote: (pos: ProjectDoorPosition) => void;
  onOpenSupplierPrice: (pos: ProjectDoorPosition) => void;
  onManageGroup: (group: PositionGroup) => void;
  onEdit: (group: PositionGroup) => void;
  onMeasure: (group: PositionGroup) => void;
  onQrCode: (group: PositionGroup) => void;
  onDuplicate: (group: PositionGroup) => void;
  onDelete: (group: PositionGroup) => void;
}

export function PositionCard({
  group,
  isDuplicating,
  onOpenStudio,
  onOpenSupplierQuote,
  onOpenSupplierPrice,
  onManageGroup,
  onEdit,
  onMeasure,
  onQrCode,
  onDuplicate,
  onDelete,
}: PositionCardProps) {
  const { can } = useCan();
  const pos = group.representative;
  const summary = summarizePositionGroup(group);
  const isGroup = summary.count > 1;
  const codeLabel = formatGroupCodes(summary.codes);
  const sc = (pos.systemConfig || {}) as Record<string, unknown>;
  const thumbnailSystemConfig = pos.systemConfig
    ? {
        ...sc,
        aluminumColor:
          (typeof sc.aluminumColor === 'string' ? sc.aluminumColor.trim() : '') ||
          pos.color?.colorHex,
      }
    : null;
  const isOutsourced = pos.fulfillmentType === 'outsourced';
  const priceSnapshot = isOutsourced && !isGroup ? (pos.supplierPriceSnapshot ?? null) : null;
  const activePriceList = useActivePriceCatalog(pos.supplierId, !!priceSnapshot).data?.priceList ?? null;
  const isOldPriceList = !!priceSnapshot && !!activePriceList && activePriceList.id !== priceSnapshot.priceListId;
  const resolvedVisual = resolvePositionVisual({
    visualMode: pos.visualMode,
    customImagePath: pos.customImagePath,
    catalogImagePath: pos.supplierDoor?.imagePath ?? null,
    systemConfig: thumbnailSystemConfig,
  });

  const statusConfig = DOOR_STATUS_MAP[pos.status] || {
    label: pos.status,
    variant: 'default' as const,
  };
  const costConfig = POSITION_COST_STATUS_MAP[pos.costStatus] ?? POSITION_COST_STATUS_MAP.estimated;
  const displayDesc = pos.description || pos.supplierDoor?.name || (pos.doorType === 'window' ? 'Cửa sổ' : 'Cửa đi');

  return (
    <div className="group bg-white rounded-block border border-slate-200 hover:border-primary transition-all flex flex-col justify-between overflow-hidden">
      <div className="p-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-xs text-slate-700 truncate" title={codeLabel.full}>
            {codeLabel.text}
          </span>
          {isGroup && (
            <span
              className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-semibold shrink-0 tabular-nums"
              title={`${summary.count} cửa cùng thiết kế`}
            >
              ×{summary.count}
            </span>
          )}
          {isOutsourced && (
            <span className={`px-1.5 py-0.5 rounded text-xs font-semibold shrink-0 ${DOOR_FULFILLMENT_TYPE_MAP.outsourced.badgeClass}`}>
              {DOOR_FULFILLMENT_TYPE_MAP.outsourced.shortLabel}
            </span>
          )}
        </div>
        {pos.designOptionId ? (
          <Badge variant="info" size="sm" title="Cửa thuộc phương án thiết kế khách chưa chọn">
            Phương án
          </Badge>
        ) : summary.isMixedStatus ? (
          <Badge variant="warning" size="sm" className="shrink-0">
            {POSITION_GROUP_LABELS.mixedStatus}
          </Badge>
        ) : (
          <Badge variant={statusConfig.variant} size="sm" className="shrink-0">
            {statusConfig.label}
          </Badge>
        )}
      </div>

      <div
        onClick={() => onOpenStudio(pos)}
        title={isOutsourced ? 'Nhấn để phác thảo mặt đứng 2D' : 'Nhấn để biên soạn bản vẽ CAD'}
        className="aspect-[4/3] w-full p-2 bg-slate-50/40 flex items-center justify-center overflow-hidden relative cursor-pointer"
      >
        {resolvedVisual.imageUrl ? (
          <img
            src={resolvedVisual.imageUrl}
            alt={pos.code}
            className="w-full h-full object-contain rounded"
          />
        ) : resolvedVisual.systemConfig ? (
          <div className="w-full h-full p-1 pointer-events-none">
            <DoorThumbnail systemConfig={resolvedVisual.systemConfig} hideDimensions={false} className="w-full h-full" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1 text-slate-300">
            <ImageOff size={26} />
            <span className="text-xs">{isOutsourced ? 'Chưa có ảnh / phác thảo 2D' : 'Chưa có bản vẽ CAD'}</span>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-100 space-y-1.5 bg-white">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 truncate" title={displayDesc}>
            {displayDesc}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="min-w-0 truncate tabular-nums font-medium">
            {pos.width} × {pos.height} mm
          </span>
          <span className="flex-none whitespace-nowrap tabular-nums text-slate-500 text-xs">
            {(pos.areaM2 ?? 0).toFixed(2)} m²
          </span>
        </div>
        {group.members.some((member) => member.apexBatchId) && <Tag tone="violet">{APEX_UNREVIEWED_LABEL}</Tag>}
        {group.members.some((member) => member.apexBatchId && member.systemConfig?.drawingSource) && (
          <Tag tone="orange">{APEX_NEEDS_REVIEW_LABEL}</Tag>
        )}
        {isGroup && (
          <p className="text-xs text-slate-400 tabular-nums text-right">
            × {summary.count} cửa = {summary.totalAreaM2.toFixed(2)} m²
          </p>
        )}

        <div className="text-xs text-slate-400 flex items-center justify-between gap-2">
          <span className="truncate">{pos.floor?.name || 'Tầng 1'}</span>
          {isOutsourced && pos.supplier?.name && (
            <span className="truncate text-primary font-medium" title={pos.supplier.name}>
              {pos.supplier.name}
            </span>
          )}
        </div>

        {isOutsourced && (
          <div className="pt-1 flex items-center justify-between gap-1.5">
            <span
              className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                summary.isMixedCostStatus ? 'bg-amber-50 text-amber-800' : costConfig.badgeClass
              }`}
            >
              {summary.isMixedCostStatus ? POSITION_GROUP_LABELS.mixedCostStatus : costConfig.shortLabel}
            </span>
            <span className="tabular-nums text-xs font-semibold text-slate-800">
              {summary.isMixedPrice
                ? POSITION_GROUP_LABELS.mixedPrice
                : `${new Intl.NumberFormat('vi-VN').format(pos.supplierCostPrice || 0)} đ/bộ`}
            </span>
          </div>
        )}

        {priceSnapshot && (
          <button
            type="button"
            onClick={() => onOpenSupplierPrice(pos)}
            className="w-full flex flex-wrap items-center gap-1 rounded-control border border-slate-200 px-2 py-1 text-left text-xs text-slate-600 hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
            title="Xem chi tiết giá vốn theo bảng giá NCC"
          >
            <span className="min-w-0 truncate">{priceSnapshot.priceListName} · v{priceSnapshot.priceListVersion}</span>
            {priceSnapshot.manualOverride && <Tag tone="amber">Nhập tay</Tag>}
            {isOldPriceList && <Tag tone="amber">Bảng giá cũ</Tag>}
          </button>
        )}

        {pos.measureNote && (
          <p className="text-xs text-slate-500 break-words leading-tight">
            <span className="font-medium text-slate-600">Ghi chú:</span> {pos.measureNote}
          </p>
        )}

        {isOutsourced && (
          <div className="pt-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onOpenStudio(pos)}
              className="h-11 md:h-8 px-2 flex items-center justify-center gap-1 rounded-control border border-slate-200 text-xs font-semibold text-slate-700 hover:border-primary/40 hover:text-primary hover:bg-primary/5 cursor-pointer transition-colors"
            >
              <PenTool size={12} />
              <span className="truncate">Phác thảo 2D</span>
            </button>
            <button
              type="button"
              onClick={() => (isGroup ? onManageGroup(group) : onOpenSupplierQuote(pos))}
              className="h-11 md:h-8 px-2 flex items-center justify-center gap-1 rounded-control border border-primary/30 bg-primary/5 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer transition-colors"
            >
              <BadgeDollarSign size={12} />
              <span className="truncate">Báo giá NCC</span>
            </button>
          </div>
        )}

        {isGroup && (
          <button
            type="button"
            onClick={() => onManageGroup(group)}
            className="h-11 md:h-8 w-full px-2 flex items-center justify-center gap-1 rounded-control border border-primary/30 bg-primary/5 text-xs font-semibold text-primary hover:bg-primary/10 cursor-pointer transition-colors"
          >
            <Layers size={12} />
            <span className="truncate">Quản lý {summary.count} cửa trong nhóm</span>
          </button>
        )}

        <div className="pt-2 border-t border-slate-100 grid grid-cols-5 gap-1.5">
          {can('project_door_position:update') && (
            <button
              type="button"
              title={isGroup ? `Chỉnh sửa cả ${summary.count} cửa` : 'Chỉnh sửa thông tin cửa'}
              aria-label="Chỉnh sửa thông tin cửa"
              onClick={() => onEdit(group)}
              className="h-11 md:h-8 flex items-center justify-center border border-slate-200 text-slate-600 hover:text-primary hover:border-primary/40 hover:bg-primary/5 rounded-control cursor-pointer transition-colors"
            >
              <Edit size={13} />
            </button>
          )}
          <button
            type="button"
            title="Đo đạc ô chờ thực tế"
            aria-label="Đo đạc ô chờ thực tế"
            onClick={() => onMeasure(group)}
            className="h-11 md:h-8 flex items-center justify-center border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-control cursor-pointer transition-colors"
          >
            <Ruler size={13} />
          </button>
          <button
            type="button"
            title="Xem mã QR"
            aria-label="Xem mã QR"
            onClick={() => onQrCode(group)}
            className="h-11 md:h-8 flex items-center justify-center border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-control cursor-pointer transition-colors"
          >
            <QrCode size={13} />
          </button>
          {can('project_door_position:create') && (
            <button
              type="button"
              title={isGroup ? `Nhân bản cả ${summary.count} cửa` : 'Nhân bản bộ cửa'}
              aria-label="Nhân bản bộ cửa"
              disabled={isDuplicating}
              onClick={() => onDuplicate(group)}
              className="h-11 md:h-8 flex items-center justify-center border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-control cursor-pointer transition-colors disabled:opacity-50"
            >
              <Copy size={13} />
            </button>
          )}
          {can('project_door_position:delete') && (
            <button
              type="button"
              title={isGroup ? `Xóa cả ${summary.count} cửa` : 'Xóa bộ cửa'}
              aria-label="Xóa bộ cửa"
              onClick={() => onDelete(group)}
              className="h-11 md:h-8 flex items-center justify-center border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 rounded-control cursor-pointer transition-colors"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
