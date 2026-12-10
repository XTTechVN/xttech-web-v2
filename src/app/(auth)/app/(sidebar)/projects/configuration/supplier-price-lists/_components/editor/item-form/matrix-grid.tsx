'use client';

import { useState } from 'react';
import { ConfirmDelete } from '@/components-remake';
import { PRICE_TIER_HINT } from '@/config';
import type { PriceAxis, SupplierPriceTier } from '@/types';
import type { MatrixViewProps } from './matrix-cells';
import { MatrixList } from './matrix-list';
import {
  type MatrixState,
  cellKey,
  lineHasPrice,
  matrixFromTiers,
  matrixToTiers,
  removeColumn,
  removeRow,
  sanitizeMatrixInput,
} from './matrix-state';
import { MatrixTable } from './matrix-table';

interface Props {
  xAxis: PriceAxis | null;
  yAxis: PriceAxis | null;
  /** Ô giá của đúng một biến thể (hoặc toàn bộ nếu mục không có biến thể) */
  tiers: SupplierPriceTier[];
  variantKey: string | null;
  /** Cho nhập giá âm (giảm trừ): chỉ khoản phát sinh. Sản phẩm cơ bản luôn >= 0 */
  allowNegative: boolean;
  /** Nhãn đơn vị tính (vd "bộ", "m²") cho tiêu đề cột giá */
  unitLabel: string;
  readOnly: boolean;
  onChange: (tiers: SupplierPriceTier[]) => void;
}

type PendingRemove = { axis: 'x' | 'y'; index: number } | null;

// Bảng giá của một biến thể (trục chọn ở thanh phía trên): hai trục = bảng cột × hàng; một trục = danh sách khoảng dọc; không trục = một ô giá.
// Ngưỡng và giá để trống = "trở lên" / "báo giá riêng". Giữ thứ tự cột/hàng cục bộ nên đang gõ ngưỡng không bị sắp xếp lại;
// cha cần gắn `key` theo mục + biến thể + trục. Chỉ ghi dữ liệu khi người dùng sửa (mở rồi lưu giữ nguyên ô giá)
export function MatrixGrid({ xAxis, yAxis, tiers, variantKey, allowNegative, unitLabel, readOnly, onChange }: Props) {
  const [state, setState] = useState<MatrixState>(() => matrixFromTiers(tiers));
  const [pendingRemove, setPendingRemove] = useState<PendingRemove>(null);

  const apply = (next: MatrixState) => {
    setState(next);
    onChange(matrixToTiers(next, variantKey));
  };

  // Thêm ngưỡng mới (lớn hơn ngưỡng cao nhất 100 đơn vị) trước ô "trở lên" nếu có; người dùng sửa lại giá trị
  const insertAt = (list: string[]) => (list[list.length - 1] === '' ? list.length - 1 : list.length);
  const nextThreshold = (list: string[]) => String(Math.max(0, ...list.filter((v) => v !== '').map(Number)) + 100);
  const addX = () => {
    const at = insertAt(state.xs);
    const cells: Record<string, string> = {};
    state.xs.forEach((_, i) => state.ys.forEach((__, j) => (cells[cellKey(i >= at ? i + 1 : i, j)] = state.cells[cellKey(i, j)] ?? '')));
    apply({ ...state, xs: [...state.xs.slice(0, at), nextThreshold(state.xs), ...state.xs.slice(at)], cells });
  };
  const addY = () => {
    const at = insertAt(state.ys);
    const cells: Record<string, string> = {};
    state.xs.forEach((_, i) => state.ys.forEach((__, j) => (cells[cellKey(i, j >= at ? j + 1 : j)] = state.cells[cellKey(i, j)] ?? '')));
    apply({ ...state, ys: [...state.ys.slice(0, at), nextThreshold(state.ys), ...state.ys.slice(at)], cells });
  };
  const doRemove = (axis: 'x' | 'y', index: number) => apply(axis === 'x' ? removeColumn(state, index) : removeRow(state, index));
  // Cột / hàng đã có giá thì hỏi lại trước khi xóa
  const requestRemove = (axis: 'x' | 'y', index: number) =>
    lineHasPrice(state, axis, index) ? setPendingRemove({ axis, index }) : doRemove(axis, index);

  const cellValues = Object.values(state.cells).map((c) => c.trim());
  const hasNegative = !allowNegative && cellValues.some((c) => c.startsWith('-'));
  const hasDashOnly = cellValues.some((c) => c === '-');

  const view: MatrixViewProps = {
    state,
    xAxis,
    yAxis,
    readOnly,
    allowNegative,
    priceHeader: `Giá / ${unitLabel} (VNĐ)`,
    setX: (i, v) => apply({ ...state, xs: state.xs.map((x, k) => (k === i ? sanitizeMatrixInput(v, false) : x)) }),
    setY: (j, v) => apply({ ...state, ys: state.ys.map((y, k) => (k === j ? sanitizeMatrixInput(v, false) : y)) }),
    setCell: (i, j, v) => apply({ ...state, cells: { ...state.cells, [cellKey(i, j)]: sanitizeMatrixInput(v, allowNegative) } }),
    addX,
    addY,
    removeX: (i) => requestRemove('x', i),
    removeY: (j) => requestRemove('y', j),
  };

  return (
    <div className="flex flex-col gap-2">
      {xAxis && yAxis ? <MatrixTable {...view} /> : <MatrixList {...view} />}
      <p className="text-xs text-slate-500">{allowNegative ? `${PRICE_TIER_HINT} · Gõ dấu - ở đầu cho khoản giảm trừ` : PRICE_TIER_HINT}</p>
      {hasDashOnly && <p className="text-xs text-amber-800">Ô chỉ có dấu - sẽ được lưu thành &quot;báo giá riêng&quot;: gõ thêm số hoặc xóa dấu -.</p>}
      {hasNegative && <p className="text-xs text-amber-800">Sản phẩm cơ bản không được giá âm: sửa các ô có dấu - trước khi lưu.</p>}

      <ConfirmDelete
        isOpen={pendingRemove !== null}
        title={pendingRemove?.axis === 'x' ? 'Xóa cột ngưỡng?' : 'Xóa ngưỡng?'}
        pending={false}
        confirmLabel="Xóa ngưỡng"
        warning=""
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) doRemove(pendingRemove.axis, pendingRemove.index);
          setPendingRemove(null);
        }}
      >
        Các ô giá đã nhập ở {pendingRemove?.axis === 'x' && yAxis ? 'cột' : 'dòng'} này sẽ bị xóa theo. Thay đổi chỉ có hiệu lực sau khi bấm Lưu.
      </ConfirmDelete>
    </div>
  );
}
