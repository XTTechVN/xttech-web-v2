'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Input } from '@/components';
import { IconAction } from '@/components-remake';
import { PRICE_AXIS_MAP } from '@/config';
import type { PriceAxis, SupplierPriceTier } from '@/types';
import { type MatrixState, cellKey, matrixFromTiers, matrixToTiers, removeColumn, removeRow } from './matrix-state';

interface Props {
  xAxis: PriceAxis | null;
  yAxis: PriceAxis | null;
  /** Ô giá của đúng một biến thể (hoặc toàn bộ nếu mục không có biến thể) */
  tiers: SupplierPriceTier[];
  variantKey: string | null;
  readOnly: boolean;
  onChange: (tiers: SupplierPriceTier[]) => void;
}

const NUM = 'h-9 text-right font-mono tabular-nums';
const onlyDigits = (v: string) => v.replace(/\D/g, '');

// Lưới giá: cột = ngưỡng trục X, hàng = ngưỡng trục Y, ô = đơn giá VNĐ. Ngưỡng và giá để trống = "trở lên" / "báo giá riêng".
// Component giữ thứ tự cột/hàng riêng nên đang gõ ngưỡng không bị sắp xếp lại; cha cần gắn `key` theo mục + biến thể + trục.
export function MatrixGrid({ xAxis, yAxis, tiers, variantKey, readOnly, onChange }: Props) {
  const [state, setState] = useState<MatrixState>(() => matrixFromTiers(tiers));

  const apply = (next: MatrixState) => {
    setState(next);
    onChange(matrixToTiers(next, variantKey));
  };

  const setX = (i: number, v: string) => apply({ ...state, xs: state.xs.map((x, k) => (k === i ? onlyDigits(v) : x)) });
  const setY = (j: number, v: string) => apply({ ...state, ys: state.ys.map((y, k) => (k === j ? onlyDigits(v) : y)) });
  const setCell = (i: number, j: number, v: string) => apply({ ...state, cells: { ...state.cells, [cellKey(i, j)]: onlyDigits(v) } });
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

  const xLabel = xAxis ? `${PRICE_AXIS_MAP[xAxis]} đến` : null;
  const yLabel = yAxis ? `${PRICE_AXIS_MAP[yAxis]} đến` : null;

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto rounded-control border border-slate-200">
        <table className="w-full text-sm">
          <caption className="sr-only">Lưới giá: cột là ngưỡng trục X, hàng là ngưỡng trục Y</caption>
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th scope="col" className="min-w-28 px-2 py-2 text-left">
                {yLabel ? `${yLabel} (mm)` : 'Đơn giá (VNĐ)'}
                {xLabel && <span className="block font-normal text-slate-500">{xLabel} (mm) →</span>}
              </th>
              {xAxis &&
                state.xs.map((x, i) => (
                  <th key={i} scope="col" className="min-w-32 px-2 py-2">
                    <div className="flex items-center gap-1">
                      <Input aria-label={`Ngưỡng X cột ${i + 1}`} className={NUM} inputMode="numeric" value={x} placeholder="Trở lên" disabled={readOnly} onChange={(e) => setX(i, e.target.value)} />
                      {!readOnly && state.xs.length > 1 && (
                        <IconAction label={`Xóa cột ${i + 1}`} danger onClick={() => apply(removeColumn(state, i))}>
                          <X size={14} />
                        </IconAction>
                      )}
                    </div>
                  </th>
                ))}
              {!xAxis && <th scope="col" className="px-2 py-2 text-right">Giá</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.ys.map((y, j) => (
              <tr key={j}>
                <th scope="row" className="px-2 py-1.5 text-left">
                  {yAxis ? (
                    <div className="flex items-center gap-1">
                      <Input aria-label={`Ngưỡng Y hàng ${j + 1}`} className={NUM} inputMode="numeric" value={y} placeholder="Trở lên" disabled={readOnly} onChange={(e) => setY(j, e.target.value)} />
                      {!readOnly && state.ys.length > 1 && (
                        <IconAction label={`Xóa hàng ${j + 1}`} danger onClick={() => apply(removeRow(state, j))}>
                          <X size={14} />
                        </IconAction>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs font-normal text-slate-500">Một mức giá</span>
                  )}
                </th>
                {(xAxis ? state.xs : ['']).map((_, i) => (
                  <td key={i} className="px-2 py-1.5">
                    <Input
                      aria-label={`Giá ô ${i + 1} - ${j + 1}`}
                      className={NUM}
                      inputMode="numeric"
                      value={state.cells[cellKey(i, j)] ?? ''}
                      placeholder="Báo giá riêng"
                      disabled={readOnly}
                      onChange={(e) => setCell(i, j, e.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly && (xAxis || yAxis) && (
        <div className="flex flex-wrap gap-2">
          {xAxis && (
            <button type="button" onClick={addX} className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary md:hover:underline">
              <Plus size={14} aria-hidden /> Thêm cột ngưỡng X
            </button>
          )}
          {yAxis && (
            <button type="button" onClick={addY} className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary md:hover:underline">
              <Plus size={14} aria-hidden /> Thêm hàng ngưỡng Y
            </button>
          )}
        </div>
      )}
    </div>
  );
}
