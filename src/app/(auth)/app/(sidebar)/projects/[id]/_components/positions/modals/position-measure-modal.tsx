'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button, Input, Modal, Select } from '@/components';
import type { MeasurePositionResponse, ProjectDoorPosition } from '@/types';
import { LoBanHint } from '../components/lo-ban-hint';

interface PositionMeasureModalProps {
  /** Các cửa của card được bấm; từ 2 cửa trở lên thì chọn cửa cần đo (mỗi cửa đo riêng) */
  positions: ProjectDoorPosition[] | null;
  isSubmitting: boolean;
  onClose: () => void;
  onMeasure: (
    payload: { posId: number; width: number; height: number; measureNote?: string },
    onSuccess: (res: MeasurePositionResponse) => void,
  ) => void;
}

export function PositionMeasureModal({
  positions,
  isSubmitting,
  onClose,
  onMeasure,
}: PositionMeasureModalProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const position = positions?.find((p) => p.id === selectedId) ?? positions?.[0] ?? null;
  const [prevPosId, setPrevPosId] = useState<number | null>(position?.id ?? null);
  const [actualWidth, setActualWidth] = useState(position?.width ?? 0);
  const [actualHeight, setActualHeight] = useState(position?.height ?? 0);
  const [measureNote, setMeasureNote] = useState(position?.measureNote || '');
  const [measureWarning, setMeasureWarning] = useState<string | null>(null);

  if (position && position.id !== prevPosId) {
    setPrevPosId(position.id);
    setActualWidth(position.width);
    setActualHeight(position.height);
    setMeasureNote(position.measureNote || '');
    setMeasureWarning(null);
  }

  const handleClose = () => {
    setSelectedId(null);
    onClose();
  };

  const handleConfirm = () => {
    if (!position) return;
    onMeasure(
      {
        posId: position.id,
        width: Number(actualWidth),
        height: Number(actualHeight),
        measureNote: measureNote.trim() || undefined,
      },
      (res) => {
        if (res.toleranceExceeded && res.warningMessage) {
          setMeasureWarning(res.warningMessage);
        } else {
          handleClose();
        }
      },
    );
  };

  return (
    <Modal
      isOpen={Boolean(position)}
      onClose={handleClose}
      title={`Khảo sát đo ô chờ thực tế - ${position?.code || ''}`}
      className="max-w-md w-full"
    >
      <div className="space-y-4">
        {positions && positions.length > 1 && (
          <Select
            label="Cửa cần đo (mỗi cửa đo riêng)"
            value={String(position?.id ?? '')}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            options={positions.map((p) => ({
              value: String(p.id),
              label: `${p.code}${p.isMeasured ? ' (đã đo)' : ''}`,
            }))}
            fullWidth
          />
        )}
        {positions && positions.length > 1 && (
          <p className="text-xs text-slate-500">
            Nếu số đo khác kích thước của nhóm, cửa này sẽ tự tách khỏi nhóm.
          </p>
        )}

        <div className="p-3 bg-slate-50 rounded-control text-xs space-y-1">
          <span className="text-slate-400 block font-semibold">
            Kích thước thiết kế ban đầu:
          </span>
          <span className="text-slate-800 font-bold text-sm block">
            {position?.width} × {position?.height} mm
          </span>
        </div>

        {measureWarning && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-control text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{measureWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Input
              type="number"
              label="Rộng thực tế (mm) *"
              value={actualWidth}
              onChange={(e) => setActualWidth(Number(e.target.value))}
              fullWidth
            />
            <LoBanHint sizeMm={actualWidth} />
          </div>
          <div>
            <Input
              type="number"
              label="Cao thực tế (mm) *"
              value={actualHeight}
              onChange={(e) => setActualHeight(Number(e.target.value))}
              fullWidth
            />
            <LoBanHint sizeMm={actualHeight} />
          </div>
        </div>

        <Input
          label="Ghi chú hiện trường"
          placeholder="Nhập ghi chú đo đạc"
          value={measureNote}
          onChange={(e) => setMeasureNote(e.target.value)}
          fullWidth
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <Button variant="outline" size="sm" onClick={handleClose}>
            Đóng
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<CheckCircle2 size={16} />}
            disabled={actualWidth <= 0 || actualHeight <= 0 || isSubmitting}
            loading={isSubmitting}
            onClick={handleConfirm}
          >
            Xác nhận số đo
          </Button>
        </div>
      </div>
    </Modal>
  );
}

