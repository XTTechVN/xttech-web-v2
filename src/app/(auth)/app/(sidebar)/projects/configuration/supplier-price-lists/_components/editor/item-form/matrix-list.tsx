'use client';

import { PRICE_AXIS_MAP } from '@/config';
import { cn } from '@/utils/cn';
import { AddTextButton, BODY, CAPTION, FRAME, HEAD, type MatrixViewProps, PriceCell, TABLE, ThresholdCell } from './matrix-cells';
import { cellKey } from './matrix-state';

const ROW_HEAD = 'sticky left-0 z-10 w-44 min-w-44 text-left';
const PRICE_COL = 'min-w-[8.25rem]';

// Bảng giá một trục: hai cột "<trục> (mm) | Giá", các khoảng xếp dọc (dễ đọc khi nhiều mốc, vd ~20 mốc độ dày tường);
// không trục: một hàng "Mọi kích thước | Giá". Trục X dùng cột i với hàng 0; trục Y dùng hàng j với cột 0
export function MatrixList({ state, xAxis, yAxis, readOnly, allowNegative, priceHeader, setX, setY, setCell, addX, addY, removeX, removeY }: MatrixViewProps) {
  const axis = xAxis ?? yAxis;
  const onX = !!xAxis;
  const list = onX ? state.xs : state.ys;
  const axisName = axis ? PRICE_AXIS_MAP[axis] : '';
  const keyOf = (k: number) => (onX ? cellKey(k, 0) : cellKey(0, k));

  return (
    <div className="flex flex-col items-start gap-1">
      <div className={FRAME}>
        <table className={TABLE}>
          <caption className="sr-only">{axis ? `Bảng giá theo ${axisName}; trống là báo giá riêng` : 'Một mức giá cho mục'}</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(HEAD, ROW_HEAD, 'z-20 px-3 py-2')}>
                <span className={CAPTION}>{axis ? `${axisName} (mm)` : 'Áp dụng'}</span>
              </th>
              <th scope="col" className={cn(HEAD, PRICE_COL, 'px-3 py-2 text-right')}>
                <span className={CAPTION}>{priceHeader}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {axis ? (
              list.map((_, k) => (
                <tr key={k}>
                  <th scope="row" className={cn(HEAD, ROW_HEAD)}>
                    <ThresholdCell
                      list={list}
                      index={k}
                      axisLabel={axisName}
                      slot="khoảng"
                      layout="row"
                      readOnly={readOnly}
                      onChange={(v) => (onX ? setX(k, v) : setY(k, v))}
                      onRemove={() => (onX ? removeX(k) : removeY(k))}
                    />
                  </th>
                  <td className={cn(BODY, PRICE_COL)}>
                    <PriceCell
                      value={state.cells[keyOf(k)] ?? ''}
                      label={`Giá khoảng ${k + 1}`}
                      allowNegative={allowNegative}
                      readOnly={readOnly}
                      onChange={(v) => (onX ? setCell(k, 0, v) : setCell(0, k, v))}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <th scope="row" className={cn(HEAD, ROW_HEAD, 'px-3 text-sm font-semibold text-primary')}>
                  Mọi kích thước
                </th>
                <td className={cn(BODY, PRICE_COL)}>
                  <PriceCell value={state.cells[cellKey(0, 0)] ?? ''} label={priceHeader} allowNegative={allowNegative} readOnly={readOnly} onChange={(v) => setCell(0, 0, v)} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {axis && !readOnly && <AddTextButton label="Thêm khoảng" onClick={onX ? addX : addY} />}
    </div>
  );
}
