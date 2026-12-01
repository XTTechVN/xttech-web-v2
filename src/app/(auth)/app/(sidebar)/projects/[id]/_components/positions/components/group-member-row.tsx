'use client';

import React, { useState } from 'react';
import { BadgeDollarSign, Check, Edit, History, QrCode, Ruler, Trash2, Unlink, X } from 'lucide-react';
import { Badge, Input } from '@/components';
import { DOOR_STATUS_MAP, POSITION_CODE_ERROR_LABELS } from '@/config';
import type { ProjectDoorPosition } from '@/types';
import { validatePositionCodes } from '@/utils';

interface GroupMemberRowProps {
  position: ProjectDoorPosition;
  /** Mã của các cửa khác trong dự án (kiểm trùng khi đổi mã) */
  otherCodes: string[];
  canUpdate: boolean;
  canDelete: boolean;
  isRenaming: boolean;
  onRename: (code: string, onDone: () => void) => void;
  onMeasure: () => void;
  onQrCode: () => void;
  onSupplierQuote: () => void;
  onHistory: () => void;
  onDetach: () => void;
  onDelete: () => void;
}

const ICON_BTN =
  'h-11 w-11 md:h-8 md:w-8 flex items-center justify-center rounded-control border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer transition-colors';

/** Một cửa trong nhóm: đổi mã tại chỗ và các thao tác riêng từng cửa */
export function GroupMemberRow({
  position,
  otherCodes,
  canUpdate,
  canDelete,
  isRenaming,
  onRename,
  onMeasure,
  onQrCode,
  onSupplierQuote,
  onHistory,
  onDetach,
  onDelete,
}: GroupMemberRowProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const statusConfig = DOOR_STATUS_MAP[position.status] || { label: position.status, variant: 'default' as const };

  const errorKey = draft === null ? null : validatePositionCodes([draft], 1, otherCodes)[0];
  const error = errorKey ? POSITION_CODE_ERROR_LABELS[errorKey] : undefined;
  const canSaveCode = draft !== null && !errorKey && draft.trim() !== position.code;

  return (
    <li className="rounded-control border border-slate-200 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        {draft === null ? (
          <span className="min-w-0 truncate text-sm font-semibold text-slate-900" title={position.code}>
            {position.code}
          </span>
        ) : (
          <div className="flex min-w-0 flex-1 items-start gap-1.5">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              error={error}
              aria-label={`Mã mới của cửa ${position.code}`}
              autoFocus
              fullWidth
            />
            <button
              type="button"
              aria-label="Lưu mã"
              title="Lưu mã"
              disabled={!canSaveCode || isRenaming}
              onClick={() => onRename(draft.trim(), () => setDraft(null))}
              className={`${ICON_BTN} border-primary/30 text-primary disabled:opacity-50`}
            >
              <Check size={14} />
            </button>
            <button
              type="button"
              aria-label="Hủy đổi mã"
              title="Hủy đổi mã"
              onClick={() => setDraft(null)}
              className={ICON_BTN}
            >
              <X size={14} />
            </button>
          </div>
        )}
        {draft === null && (
          <div className="flex flex-none items-center gap-1.5">
            {position.isMeasured && (
              <Badge variant="success" size="sm">
                Đã đo
              </Badge>
            )}
            <Badge variant={statusConfig.variant} size="sm">
              {statusConfig.label}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {canUpdate && (
          <button
            type="button"
            aria-label="Đổi mã cửa"
            title="Đổi mã cửa"
            onClick={() => setDraft(position.code)}
            className={ICON_BTN}
          >
            <Edit size={14} />
          </button>
        )}
        <button type="button" aria-label="Đo đạc cửa này" title="Đo đạc cửa này" onClick={onMeasure} className={ICON_BTN}>
          <Ruler size={14} />
        </button>
        <button type="button" aria-label="Xem mã QR cửa này" title="Xem mã QR cửa này" onClick={onQrCode} className={ICON_BTN}>
          <QrCode size={14} />
        </button>
        {position.fulfillmentType === 'outsourced' && (
          <button
            type="button"
            aria-label="Báo giá NCC cửa này"
            title="Báo giá NCC cửa này"
            onClick={onSupplierQuote}
            className={ICON_BTN}
          >
            <BadgeDollarSign size={14} />
          </button>
        )}
        <button type="button" aria-label="Lịch sử cửa này" title="Lịch sử cửa này" onClick={onHistory} className={ICON_BTN}>
          <History size={14} />
        </button>
        {canUpdate && (
          <button
            type="button"
            aria-label="Tách khỏi nhóm"
            title="Tách khỏi nhóm (thành card riêng)"
            onClick={onDetach}
            className={ICON_BTN}
          >
            <Unlink size={14} />
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            aria-label="Xóa cửa này"
            title="Xóa cửa này khỏi nhóm"
            onClick={onDelete}
            className={`${ICON_BTN} ml-auto text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500`}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </li>
  );
}
