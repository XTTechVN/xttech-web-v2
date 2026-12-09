'use client';

import React from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { COMBO_TARGET_OPTIONS } from '@/config';
import type { AccessoryCombo, ComboSetResult, ComboTarget } from '@/types';
import { MAX_COMBO_QTY, MIN_COMBO_QTY, clampComboQty, type ComboQuantityControl } from './types';
import { SelectedComboItems } from './selected-combo-items';

interface SelectedComboCardProps {
  combo: AccessoryCombo;
  comboSet?: ComboSetResult;
  comboQuantity: ComboQuantityControl;
  isCalculating?: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
}

const STEP_BUTTON =
  'w-5 h-5 rounded flex items-center justify-center hover:bg-gray-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

export const SelectedComboCard: React.FC<SelectedComboCardProps> = ({
  combo,
  comboSet,
  comboQuantity,
  isCalculating,
  isExpanded,
  onToggleExpand,
  onRemove,
}) => {
  const { settings, setAuto, setTarget, setOverride } = comboQuantity.advanced;
  const quantity = clampComboQty(comboQuantity.quantities[String(combo.id)]);
  const isAuto = settings.autoIds.includes(combo.id);
  const target = settings.targets[String(combo.id)] ?? comboSet?.target ?? 'none';
  const suggested = comboSet?.suggestedQuantity ?? null;
  const { calcFailed } = comboQuantity;
  const price = isCalculating || calcFailed || !comboSet ? null : comboSet.totalPrice;
  const priceFallback = isCalculating ? 'Đang tính…' : calcFailed ? 'Không tính được' : '–';

  const commitQuantity = (input: HTMLInputElement) => {
    const raw = input.value.trim();
    const value = Number(raw);
    if (raw !== '' && Number.isFinite(value) && clampComboQty(value) !== quantity) {
      comboQuantity.onSet(combo.id, value);
    } else {
      // Nhập trống, nhập chữ hoặc không đổi được số: trả ô về số đang dùng
      input.value = String(quantity);
    }
  };

  return (
    <div className="p-3 hover:bg-slate-50/50 transition-colors space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="min-w-0 flex-1">
          <span className="font-bold text-slate-900 truncate block" title={combo.name}>
            {combo.name}
          </span>
          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
            <span>{combo.code || '---'}</span>
            <span>·</span>
            <span>{(combo.comboItems || []).length} vật tư</span>
            <button type="button" onClick={onToggleExpand} className="text-primary hover:underline cursor-pointer font-medium">
              {isExpanded ? 'Ẩn chi tiết' : 'Xem chi tiết'}
            </button>
          </div>
        </div>
        <span className={`text-xs tabular-nums shrink-0 ${price ? 'font-bold text-primary' : 'text-slate-400'}`}>
          {price === null ? priceFallback : `${price.toLocaleString('vi-VN')} đ`}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
          title="Hủy combo này"
        >
          <X size={14} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
        <label className="flex items-center gap-1.5">
          <span>Dùng cho</span>
          <select
            value={target}
            onChange={(e) => setTarget(combo.id, e.target.value as ComboTarget)}
            className="rounded-lg border border-gray-300 bg-white px-1.5 py-1 text-[11px] cursor-pointer"
          >
            {COMBO_TARGET_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-1.5">
          <span>Số bộ</span>
          <div className="inline-flex items-center gap-1 border border-gray-300 rounded-lg p-0.5 bg-gray-50">
            <button
              type="button"
              onClick={() => comboQuantity.onUpdate(combo.id, -1)}
              disabled={quantity <= MIN_COMBO_QTY}
              aria-label={`Giảm số bộ của combo ${combo.name}`}
              className={STEP_BUTTON}
            >
              <Minus size={11} />
            </button>
            {/* key theo số đang dùng: số đổi từ ngoài thì ô tự nạp lại, không cần effect */}
            <input
              key={quantity}
              type="text"
              inputMode="numeric"
              defaultValue={quantity}
              aria-label={`Số bộ của combo ${combo.name}`}
              onBlur={(e) => commitQuantity(e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitQuantity(e.currentTarget);
              }}
              className="w-8 bg-transparent text-center font-bold text-gray-900 tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => comboQuantity.onUpdate(combo.id, 1)}
              disabled={quantity >= MAX_COMBO_QTY}
              aria-label={`Tăng số bộ của combo ${combo.name}`}
              className={STEP_BUTTON}
            >
              <Plus size={11} />
            </button>
          </div>
        </div>
        {isAuto && suggested !== null && <span className="font-semibold text-emerald-700">Tự động</span>}
        {isAuto && comboSet && suggested === null && (
          <span className="text-amber-700">Chưa tự tính được, đang dùng {quantity}</span>
        )}
        {!isAuto && suggested !== null && (
          <button type="button" onClick={() => setAuto(combo.id, true)} className="text-primary hover:underline cursor-pointer font-medium">
            Dùng số đề xuất ({suggested})
          </button>
        )}
      </div>

      {isExpanded && (
        <SelectedComboItems
          combo={combo}
          comboSet={comboSet}
          overrides={settings.overrides[String(combo.id)] ?? {}}
          isCalculating={isCalculating}
          calcFailed={calcFailed}
          onOverride={(accessoryId, value) => setOverride(combo.id, accessoryId, value)}
        />
      )}
    </div>
  );
};
