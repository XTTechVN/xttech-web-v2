'use client';

import React from 'react';
import { RotateCcw } from 'lucide-react';
import { formatAccessoryUnit, type AccessoryCombo, type ComboSetResult } from '@/types';

const OVERRIDE_MAX = 999;

const formatMoney = (value: number | null) =>
  value === null ? '–' : `${value.toLocaleString('vi-VN', { maximumFractionDigits: 0 })} đ`;

interface SelectedComboItemsProps {
  combo: AccessoryCombo;
  comboSet?: ComboSetResult;
  overrides: Record<string, number>;
  /** Đang tính lại: tiền cũ chưa khớp số vừa sửa nên không hiện */
  isCalculating?: boolean;
  calcFailed?: boolean;
  onOverride: (accessoryId: number, quantity: number | null) => void;
}

/** Bảng món của một combo: SL gốc và ô ghi đè (để trống = số mặc định, hiện mờ) */
export const SelectedComboItems: React.FC<SelectedComboItemsProps> = ({
  combo,
  comboSet,
  overrides,
  isCalculating,
  calcFailed,
  onOverride,
}) => {
  const comboItems = combo.comboItems || [];
  const itemsWithoutId = comboItems.filter((item) => !item.accessoryId);
  const rows = comboSet?.items ?? [];
  if (comboItems.length === 0) return null;
  if (rows.length === 0) {
    const message = isCalculating
      ? 'Đang tính số lượng từng món…'
      : calcFailed
        ? 'Không tính được số lượng từng món.'
        : 'Chưa có số liệu từng món.';
    return <p className="text-[11px] text-slate-400 italic px-1">{message}</p>;
  }

  let withoutIdIndex = 0;
  return (
    <div className="overflow-x-auto">
    <table className="w-full text-[11px] bg-slate-50/80 rounded-lg border border-slate-200/60">
      <thead>
        <tr className="text-slate-500 text-left">
          <th className="px-2 py-1 font-semibold">Phụ kiện</th>
          <th className="px-2 py-1 font-semibold text-right w-16">SL gốc</th>
          <th className="px-2 py-1 font-semibold text-right w-32">Số lượng</th>
          <th className="px-2 py-1 font-semibold text-right w-24" title="Đơn giá đã phân bổ từ giá combo">
            Đơn giá
          </th>
          <th className="px-2 py-1 font-semibold text-right w-24">Thành tiền</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => {
          const item = row.accessoryId
            ? comboItems.find((i) => i.accessoryId === row.accessoryId)
            : itemsWithoutId[withoutIdIndex++];
          const name = item?.accessoryName || item?.accessoryCode || `Phụ kiện #${row.accessoryId ?? idx + 1}`;
          const unit = formatAccessoryUnit(item?.unit) || 'Cái';
          const override = row.accessoryId ? overrides[String(row.accessoryId)] : undefined;
          return (
            <tr key={`${row.accessoryId}-${idx}`} className="border-t border-slate-200/60 text-slate-700">
              <td className="px-2 py-1">
                <span className="block font-medium">{name}</span>
                {item?.note && <span className="block text-[10px] text-slate-400 italic">{item.note}</span>}
              </td>
              <td className="px-2 py-1 text-right tabular-nums text-slate-500">{row.declaredQuantity}</td>
              <td className="px-2 py-1">
                <div className="flex items-center justify-end gap-1">
                  {override !== undefined && row.accessoryId && (
                    <button
                      type="button"
                      onClick={() => onOverride(row.accessoryId as number, null)}
                      aria-label={`Bỏ ghi đè ${name}`}
                      title={`Về mặc định ${row.defaultQuantity}`}
                      className="p-0.5 text-slate-400 hover:text-primary cursor-pointer"
                    >
                      <RotateCcw size={11} />
                    </button>
                  )}
                  {row.overridable && row.accessoryId ? (
                    <input
                      type="number"
                      min={0}
                      max={OVERRIDE_MAX}
                      inputMode="numeric"
                      value={override ?? ''}
                      placeholder={String(row.defaultQuantity)}
                      aria-label={`Ghi đè số lượng ${name}`}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const value = Number(raw);
                        if (raw === '') onOverride(row.accessoryId as number, null);
                        else if (Number.isInteger(value) && value >= 0 && value <= OVERRIDE_MAX) {
                          onOverride(row.accessoryId as number, value);
                        }
                      }}
                      className="w-14 rounded border border-gray-300 bg-white px-1 py-0.5 text-right font-semibold tabular-nums focus:outline-none focus:border-primary"
                    />
                  ) : (
                    <span className="font-semibold tabular-nums" title="Món này không ghi đè được">
                      {row.quantity}
                    </span>
                  )}
                  <span className="w-8 text-slate-400">{unit}</span>
                </div>
              </td>
              <td className="px-2 py-1 text-right tabular-nums whitespace-nowrap text-slate-500">
                {formatMoney(calcFailed ? null : row.unitPrice)}
              </td>
              <td className="px-2 py-1 text-right tabular-nums whitespace-nowrap font-semibold">
                {isCalculating ? '…' : formatMoney(calcFailed ? null : row.totalPrice)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
};
