'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Zap } from 'lucide-react';
import { POSITION_DOOR_TYPE_LABEL_MAP } from '@/config';
import type { QuotationDoorItemSnapshot } from '@/types';
import { formatMoneyInput, onlyDigits } from '@/utils';
import { PriceBlock } from './quotation-primitives';
import { QuotationDoorRow } from './quotation-door-row';
import { groupItemsByFloor } from '../utils/quotation-form-utils';
import type { useQuotationPriceDrafts } from '../hooks/use-quotation-price-drafts';

type PriceDrafts = ReturnType<typeof useQuotationPriceDrafts>;

interface QuotationDoorsTableProps {
  items: QuotationDoorItemSnapshot[];
  isSeparated: boolean;
  isLocked: boolean;
  isSaving: boolean;
  drafts: PriceDrafts;
  onSave: () => void;
  /** Thiếu quyền xem đủ giá vốn: ẩn giá vốn, cảnh báo thấp hơn chi phí và banner giá vốn tạm tính NCC */
  hideCost?: boolean;
}

const HEADER_CELL = 'py-2.5 px-2 whitespace-nowrap';
const FILTER_SELECT =
  'text-xs border border-slate-200 rounded px-2 py-1 bg-white outline-none focus:border-primary cursor-pointer';
const ALL = 'all';
const NO_TYPE = 'other';

const isSelectable = (item: QuotationDoorItemSnapshot) => item.fulfillmentType !== 'outsourced';
const typeKey = (item: QuotationDoorItemSnapshot) => item.doorType || NO_TYPE;
const typeLabel = (key: string) =>
  key === NO_TYPE ? 'Khác' : (POSITION_DOOR_TYPE_LABEL_MAP[key] ?? key);

export function QuotationDoorsTable({
  items,
  isSeparated,
  isLocked,
  isSaving,
  drafts,
  onSave,
  hideCost = false,
}: QuotationDoorsTableProps) {
  const [batchUnitPrice, setBatchUnitPrice] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [floorFilter, setFloorFilter] = useState<string>(ALL);
  const [typeFilter, setTypeFilter] = useState<string>(ALL);
  const canSelect = !isLocked;
  const baseColumnCount = isSeparated ? 7 : 6;
  const columnCount = (hideCost ? baseColumnCount - 1 : baseColumnCount) + (canSelect ? 1 : 0);
  const inHouseItems = items.filter(isSelectable);
  const outsourcedCount = items.length - inHouseItems.length;

  const floorOptions = useMemo(() => Array.from(new Set(items.map((i) => i.floorName))), [items]);
  const typeOptions = useMemo(() => Array.from(new Set(items.map(typeKey))), [items]);
  const visibleItems = useMemo(
    () =>
      items.filter(
        (i) =>
          (floorFilter === ALL || i.floorName === floorFilter) &&
          (typeFilter === ALL || typeKey(i) === typeFilter),
      ),
    [items, floorFilter, typeFilter],
  );
  // Chỉ tính các cửa còn tồn tại trong báo giá (đồng bộ lại có thể làm mất cửa)
  const selectedItems = useMemo(
    () => inHouseItems.filter((i) => selectedIds.has(i.positionId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, selectedIds],
  );

  const setChecked = (target: QuotationDoorItemSnapshot[], checked: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      target.filter(isSelectable).forEach((i) => (checked ? next.add(i.positionId) : next.delete(i.positionId)));
      return next;
    });
  const toggleOne = (item: QuotationDoorItemSnapshot) =>
    setChecked([item], !selectedIds.has(item.positionId));
  const allChecked = (target: QuotationDoorItemSnapshot[]) => {
    const eligible = target.filter(isSelectable);
    return eligible.length > 0 && eligible.every((i) => selectedIds.has(i.positionId));
  };
  const someChecked = (target: QuotationDoorItemSnapshot[]) =>
    target.some((i) => isSelectable(i) && selectedIds.has(i.positionId));
  const estimatedOutsourcedCount = items.filter(
    (item) => item.fulfillmentType === 'outsourced' && item.costStatus === 'estimated',
  ).length;

  const handleApplyBatch = (targetItems: QuotationDoorItemSnapshot[]) => {
    const val = Number(batchUnitPrice);
    if (!Number.isFinite(val) || val <= 0) return;
    drafts.applyBatchUnitPrice(targetItems, val);
  };

  return (
    <PriceBlock
      title={`Chi tiết từng bộ cửa (${items.length})`}
      description={
        hideCost
          ? 'Giá bán của từng bộ cửa. Cửa tự sản xuất hỗ trợ sửa theo đ/m² hoặc cả bộ; cửa nhập nguyên bộ NCC sửa trực tiếp theo đ/bộ.'
          : 'Chi phí và giá bán của từng bộ cửa. Cửa tự sản xuất hỗ trợ sửa theo đ/m² hoặc cả bộ; cửa nhập nguyên bộ NCC sửa trực tiếp theo đ/bộ.'
      }
    >
      {items.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">
          Báo giá này chưa có dữ liệu chi tiết từng bộ cửa.
        </p>
      ) : (
        <div className="space-y-3">
          {!hideCost && estimatedOutsourcedCount > 0 && (
            <div className="flex items-start gap-2 rounded-control border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-800">
              <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
              <span>
                Có <span className="font-semibold">{estimatedOutsourcedCount}</span> cửa nhập nguyên bộ
                đang dùng giá vốn <span className="font-semibold">tạm tính</span> từ danh mục NCC.
                Vui lòng cập nhật báo giá NCC trước khi chốt hợp đồng chính thức.
              </span>
            </div>
          )}

          {/* Thanh công cụ áp dụng nhanh đơn giá (chỉ áp dụng cho cửa tự sản xuất tính theo m²) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 bg-slate-50/80 border border-slate-200/80 rounded-control text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Zap size={14} className="text-amber-500 fill-amber-500" />
                Áp dụng nhanh đơn giá:
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="VD: 2.200.000"
                  value={formatMoneyInput(batchUnitPrice)}
                  onChange={(e) => setBatchUnitPrice(onlyDigits(e.target.value))}
                  disabled={isLocked || inHouseItems.length === 0}
                  className="w-32 text-right text-xs font-semibold tabular-nums border rounded px-2 py-1 bg-white outline-none focus:border-primary disabled:bg-slate-100"
                />
                <span className="text-slate-500 font-medium">đ/m²</span>
              </div>
              <button
                type="button"
                disabled={
                  !batchUnitPrice ||
                  Number(batchUnitPrice) <= 0 ||
                  isLocked ||
                  selectedItems.length === 0
                }
                onClick={() => handleApplyBatch(selectedItems)}
                className="px-2.5 py-1 rounded bg-slate-800 text-white font-medium hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Áp dụng ({selectedItems.length} bộ đã chọn)
              </button>
              {selectedItems.length === 0 && !isLocked && (
                <span className="text-xs text-slate-400">Tích chọn cửa trong bảng bên dưới để áp dụng</span>
              )}
              {outsourcedCount > 0 && (
                <span className="text-xs text-slate-400">
                  Cửa nhập NCC ({outsourcedCount}) tính theo Bộ, không chọn được
                </span>
              )}
            </div>
            {drafts.hasAnyManual && (
              <button
                type="button"
                disabled={isLocked}
                onClick={drafts.revertAllToSuggested}
                className="text-slate-500 hover:text-amber-600 font-medium text-xs underline cursor-pointer"
              >
                Khôi phục tất cả giá gợi ý
              </button>
            )}
          </div>

          {canSelect && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">Lọc để chọn nhanh:</span>
              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
                className={FILTER_SELECT}
                aria-label="Lọc theo tầng"
              >
                <option value={ALL}>Tất cả tầng</option>
                {floorOptions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={FILTER_SELECT}
                aria-label="Lọc theo loại cửa"
              >
                <option value={ALL}>Tất cả loại cửa</option>
                {typeOptions.map((t) => (
                  <option key={t} value={t}>
                    {typeLabel(t)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setChecked(visibleItems, true)}
                className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Chọn tất cả đang hiện ({visibleItems.filter(isSelectable).length})
              </button>
              {selectedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-slate-500 hover:text-primary underline cursor-pointer"
                >
                  Bỏ chọn tất cả ({selectedItems.length})
                </button>
              )}
              {visibleItems.length !== items.length && (
                <span className="text-slate-400">
                  Đang hiện {visibleItems.length}/{items.length} bộ
                </span>
              )}
            </div>
          )}

          {drafts.changedCount > 0 && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-control bg-primary/5 border border-primary/20 text-xs text-primary">
              <span>Bạn đã sửa {drafts.changedCount} giá bán. Lưu sẽ cập nhật lại báo giá.</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={drafts.resetDrafts}
                  className="px-2 py-1 rounded border border-primary/30 hover:bg-primary/10 cursor-pointer"
                >
                  Hoàn tác
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onSave}
                  className="px-2 py-1 rounded bg-primary text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu giá bán'}
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400">
                  {canSelect && (
                    <th className="py-2.5 pl-3 pr-1 w-8">
                      <input
                        type="checkbox"
                        checked={allChecked(visibleItems)}
                        ref={(el) => {
                          if (el) el.indeterminate = !allChecked(visibleItems) && someChecked(visibleItems);
                        }}
                        onChange={() => setChecked(visibleItems, !allChecked(visibleItems))}
                        aria-label="Chọn tất cả cửa đang hiện"
                        className="h-3.5 w-3.5 cursor-pointer accent-primary"
                      />
                    </th>
                  )}
                  <th className={`min-w-[230px] ${HEADER_CELL}`}>Vị trí</th>
                  <th className={HEADER_CELL}>Kích thước (mm)</th>
                  <th className={`${HEADER_CELL} text-right`}>Diện tích (m²)</th>
                  {!hideCost && <th className={`${HEADER_CELL} text-right`}>Chi phí vốn</th>}
                  {isSeparated ? (
                    <>
                      <th className={`${HEADER_CELL} text-right`}>Đơn giá cửa</th>
                      <th className={`${HEADER_CELL} text-right`}>Phụ kiện (đ/bộ)</th>
                      <th className={`${HEADER_CELL} text-right`}>Tổng thành tiền</th>
                    </>
                  ) : (
                    <>
                      <th className={`${HEADER_CELL} text-right`}>Đơn giá (đ/m²)</th>
                      <th className={`${HEADER_CELL} text-right`}>Thành tiền (đ)</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="text-xs">
                {visibleItems.length === 0 && (
                  <tr>
                    <td colSpan={columnCount} className="py-6 text-center text-slate-400">
                      Không có cửa nào khớp bộ lọc.
                    </td>
                  </tr>
                )}
                {groupItemsByFloor(visibleItems).map(([floorName, floorItems]) => {
                  return (
                    <React.Fragment key={floorName}>
                      <tr className="bg-slate-50/90 border-y border-slate-200/60">
                        <td colSpan={columnCount} className="py-2 px-3">
                          <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer w-fit">
                            {canSelect && (
                              <input
                                type="checkbox"
                                checked={allChecked(floorItems)}
                                ref={(el) => {
                                  if (el) el.indeterminate = !allChecked(floorItems) && someChecked(floorItems);
                                }}
                                disabled={!floorItems.some(isSelectable)}
                                onChange={() => setChecked(floorItems, !allChecked(floorItems))}
                                aria-label={`Chọn cả ${floorName}`}
                                className="h-3.5 w-3.5 cursor-pointer accent-primary disabled:opacity-40"
                              />
                            )}
                            {floorName} ({floorItems.length} bộ)
                          </label>
                        </td>
                      </tr>
                      {floorItems.map((item) => (
                        <QuotationDoorRow
                          key={item.positionId}
                          item={item}
                          isSeparated={isSeparated}
                          isLocked={isLocked}
                          drafts={drafts}
                          hideCost={hideCost}
                          isSelected={selectedIds.has(item.positionId)}
                          onToggleSelect={canSelect ? () => toggleOne(item) : undefined}
                        />
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PriceBlock>
  );
}
