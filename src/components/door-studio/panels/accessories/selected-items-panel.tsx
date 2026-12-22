'use client';

import React, { useState } from 'react';
import {
  AccessoryCombo,
  Accessory,
  SelectedAccessoryItem,
  DoorCalculateResponse,
  formatAccessoryUnit,
} from '@/types';
import { Trash2, X, Package, Boxes, Minus, Plus } from 'lucide-react';
import type { ComboQuantityControl } from './types';
import { SelectedComboCard } from './selected-combo-card';
import { MissingComboRow } from './missing-combo-row';
import { HardwareWarningsBanner } from '../results';

interface SelectedItemsPanelProps {
  /** Đang ở chế độ Phụ kiện lẻ: ẩn toàn bộ phần thuộc combo */
  individualOnly?: boolean;
  selectedCombos: AccessoryCombo[];
  /** Id combo đã chọn nhưng không còn trong danh mục */
  missingComboIds: number[];
  /** Số combo đã chọn đang chờ danh mục tải xong */
  pendingComboCount: number;
  onToggleCombo: (comboId: number) => void;
  comboQuantity: ComboQuantityControl;
  selectedAccessories: SelectedAccessoryItem[];
  accessories: Accessory[];
  onUpdateAccessoryQty: (accessoryId: number, delta: number) => void;
  onSetAccessoryQty: (accessoryId: number, qty: number) => void;
  onClearAll?: () => void;
  calcData?: DoorCalculateResponse | null;
  isCalculating?: boolean;
}

export const SelectedItemsPanel: React.FC<SelectedItemsPanelProps> = ({
  individualOnly = false,
  selectedCombos,
  missingComboIds,
  pendingComboCount,
  onToggleCombo,
  comboQuantity,
  selectedAccessories,
  accessories,
  onUpdateAccessoryQty,
  onSetAccessoryQty,
  onClearAll,
  calcData,
  isCalculating,
}) => {
  const [collapsedComboIds, setCollapsedComboIds] = useState<number[]>([]);

  const toggleCollapseCombo = (comboId: number) => {
    setCollapsedComboIds((prev) =>
      prev.includes(comboId) ? prev.filter((id) => id !== comboId) : [...prev, comboId]
    );
  };

  const comboCount = individualOnly
    ? 0
    : selectedCombos.length + missingComboIds.length + pendingComboCount;
  const totalCount = comboCount + selectedAccessories.length;

  return (
    <div className="space-y-2.5">
      {!individualOnly && (
        <HardwareWarningsBanner warnings={calcData?.hardwareWarnings} compact />
      )}

      <div className="flex items-center justify-between">
        <div className="font-bold text-xs text-gray-800 flex items-center gap-1.5">
          <span>
            {individualOnly
              ? `Phụ kiện lẻ đã chọn (${totalCount})`
              : `Chi tiết (${totalCount} mục đã chọn)`}
          </span>
          {comboCount > 0 && (
            <span className="text-[11px] font-normal text-blue-600">
              ({comboCount} combo)
            </span>
          )}
          {!individualOnly && selectedAccessories.length > 0 && (
            <span className="text-[11px] font-normal text-emerald-600">
              ({selectedAccessories.length} phụ kiện rời)
            </span>
          )}
        </div>

        {totalCount > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Trash2 size={12} />
            <span>Hủy tất cả</span>
          </button>
        )}
      </div>

      {totalCount === 0 ? (
        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center bg-white/70 space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Boxes size={22} />
          </div>
          <p className="text-xs font-semibold text-slate-700">
            {individualOnly
              ? 'Chưa có phụ kiện lẻ nào được chọn cho cửa này'
              : 'Chưa có combo phụ kiện nào được gán cho cửa này'}
          </p>
          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
            {individualOnly
              ? 'Bấm "Thêm" ở danh sách bên trái để gán phụ kiện lẻ.'
              : 'Chọn các mục ở cột bên trái (Khung, Cánh, Hướng mở hoặc Phụ kiện lẻ) để gán vật tư tương ứng.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {comboCount > 0 && (
            <div className="bg-white border border-primary/20 rounded-xl overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2 bg-primary/5 border-b border-primary/10 font-bold text-[11px] text-primary flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Boxes size={13} />
                  <span>Combo phụ kiện đã chọn ({comboCount})</span>
                </div>
              </div>
              <div className="divide-y divide-gray-100">
                {pendingComboCount > 0 && (
                  <p className="px-3.5 py-2 text-[11px] text-slate-500">
                    {pendingComboCount} combo đã chọn đang chờ tải danh mục, vẫn được giữ nguyên trên cửa.
                  </p>
                )}
                {missingComboIds.map((id) => (
                  <MissingComboRow key={id} comboId={id} onRemove={() => onToggleCombo(id)} />
                ))}
                {selectedCombos.map((c) => (
                  <SelectedComboCard
                    key={c.id}
                    combo={c}
                    comboSet={calcData?.comboSets?.find((s) => s.comboId === c.id)}
                    comboQuantity={comboQuantity}
                    isCalculating={isCalculating}
                    isExpanded={!collapsedComboIds.includes(c.id)}
                    onToggleExpand={() => toggleCollapseCombo(c.id)}
                    onRemove={() => onToggleCombo(c.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {selectedAccessories.length > 0 && (
            <div className="bg-white border border-emerald-200 rounded-xl overflow-hidden shadow-2xs">
              <div className="px-3 py-1.5 bg-emerald-50/70 border-b border-emerald-100 font-bold text-[11px] text-emerald-800 flex items-center gap-1.5">
                <Package size={13} />
                <span>Phụ kiện rời đã chọn ({selectedAccessories.length})</span>
              </div>
              <div className="divide-y divide-gray-100">
                {selectedAccessories.map((item, idx) => {
                  const acc = accessories.find((a) => a.id === item.accessoryId);
                  const price = acc?.costPrice || 0;
                  const unitLabel = formatAccessoryUnit(acc?.unit) || 'Cái';
                  return (
                    <div
                      key={`sel-acc-${item.accessoryId}-${idx}`}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900 truncate">
                          {acc?.name || `Phụ kiện #${item.accessoryId}`}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {acc?.code || '---'} {price > 0 && `· ${price.toLocaleString('vi-VN')} đ/${unitLabel}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center gap-1 border border-gray-300 rounded-lg p-0.5 bg-gray-50">
                          <button
                            type="button"
                            onClick={() => onUpdateAccessoryQty(item.accessoryId, -1)}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-gray-200 cursor-pointer"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="w-8 text-center font-bold text-gray-900 text-[11px] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateAccessoryQty(item.accessoryId, 1)}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-gray-200 cursor-pointer"
                          >
                            <Plus size={11} />
                          </button>
                        </div>

                        <span className="font-bold text-gray-900 text-xs w-20 text-right tabular-nums">
                          {(price * item.quantity).toLocaleString('vi-VN')} đ
                        </span>

                        <button
                          type="button"
                          onClick={() => onSetAccessoryQty(item.accessoryId, 0)}
                          className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          title="Xóa phụ kiện này"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
