'use client';

import React, { useMemo } from 'react';
import { ListPlus } from 'lucide-react';
import { Button, Input, Switch } from '@/components';
import {
  POSITION_CODE_ERROR_LABELS,
  POSITION_CODE_MAX_LENGTH,
  POSITION_GROUP_LABELS,
} from '@/config';
import { padPositionCodes, suggestSequentialCodes, validatePositionCodes } from '@/utils';

interface DoorCodeListInputProps {
  /** Số cửa cần nhập mã (đã giới hạn 1..100 khi hiển thị) */
  quantity: number;
  codes: string[];
  onChangeCodes: (codes: string[]) => void;
  /** Mã đã có trong dự án (kiểm trùng không phân biệt hoa thường) */
  existingCodes: string[];
  /** Hộp "Gộp thành 1 card"; bỏ trống để ẩn (vd. nhân bản, thêm cửa vào nhóm) */
  groupDoors?: boolean;
  onChangeGroupDoors?: (value: boolean) => void;
  autoFocusFirst?: boolean;
}

/** N ô mã theo số lượng, gợi ý mã liên tiếp, báo trùng ngay khi gõ, tùy chọn gộp 1 card */
export function DoorCodeListInput({
  quantity,
  codes,
  onChangeCodes,
  existingCodes,
  groupDoors,
  onChangeGroupDoors,
  autoFocusFirst,
}: DoorCodeListInputProps) {
  const padded = useMemo(() => padPositionCodes(codes, quantity), [codes, quantity]);
  const errors = useMemo(
    () => validatePositionCodes(padded, padded.length, existingCodes),
    [padded, existingCodes],
  );
  const isMultiple = padded.length > 1;
  const canAutoFill = isMultiple && Boolean(padded[0].trim());

  const handleChange = (index: number, value: string) => {
    const next = [...padded];
    next[index] = value;
    onChangeCodes(next);
  };

  const handleAutoFill = () => {
    const following = suggestSequentialCodes(padded[0], padded.length - 1, existingCodes);
    onChangeCodes([padded[0], ...following]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-700">
          {isMultiple ? `Mã từng cửa (${padded.length}) *` : 'Mã cửa (Code) *'}
        </span>
        {isMultiple && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<ListPlus size={14} />}
            className="h-11 md:h-9"
            disabled={!canAutoFill}
            onClick={handleAutoFill}
          >
            {POSITION_GROUP_LABELS.autoFillCodes}
          </Button>
        )}
      </div>

      <div
        className={
          isMultiple
            ? 'grid max-h-60 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2'
            : 'grid grid-cols-1 gap-2.5'
        }
      >
        {padded.map((code, index) => {
          const errorKey = errors[index];
          // Ô còn trống chưa báo lỗi để khỏi đỏ cả danh sách ngay khi đổi số lượng
          const error = errorKey && errorKey !== 'empty' ? POSITION_CODE_ERROR_LABELS[errorKey] : undefined;
          return (
            <Input
              key={index}
              label={isMultiple ? `Cửa ${index + 1}` : undefined}
              placeholder={isMultiple ? 'VD: T1-S3' : 'Nhập mã cửa (VD: D1-01)'}
              value={code}
              maxLength={POSITION_CODE_MAX_LENGTH + 20}
              onChange={(e) => handleChange(index, e.target.value)}
              error={error}
              autoFocus={autoFocusFirst && index === 0}
              fullWidth
            />
          );
        })}
      </div>

      {isMultiple && onChangeGroupDoors && (
        <div className="flex items-center justify-between gap-3 rounded-control border border-slate-200 bg-slate-50/70 px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-700">{POSITION_GROUP_LABELS.groupToggle}</p>
            <p className="text-[11px] text-slate-500">{POSITION_GROUP_LABELS.groupToggleHint}</p>
          </div>
          <Switch
            checked={Boolean(groupDoors)}
            onChange={(e) => onChangeGroupDoors(e.target.checked)}
            aria-label={POSITION_GROUP_LABELS.groupToggle}
          />
        </div>
      )}
    </div>
  );
}
