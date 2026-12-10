'use client';

import { PRICE_AXIS_MAP } from '@/config';
import { cn } from '@/utils/cn';
import { AddRoundButton, AddTextButton, BODY, CAPTION, FRAME, HEAD, type MatrixViewProps, PriceCell, TABLE, ThresholdCell } from './matrix-cells';
import { cellKey } from './matrix-state';

const ROW_HEAD = 'sticky left-0 z-10 w-44 min-w-44';
const COL = 'min-w-[8.25rem]';

// Bảng giá hai trục: hàng tiêu đề = ngưỡng trục cột (X), cột tiêu đề = ngưỡng trục hàng (Y). Bảng co theo nội dung, cuộn ngang
// khi nhiều cột (cột tiêu đề hàng dính). "+" thêm cột nằm sát mép phải hàng tiêu đề, "+ Thêm hàng ngưỡng" ngay dưới bảng
export function MatrixTable({ state, xAxis, yAxis, readOnly, allowNegative, setX, setY, setCell, addX, addY, removeX, removeY }: MatrixViewProps) {
  const xName = xAxis ? PRICE_AXIS_MAP[xAxis] : '';
  const yName = yAxis ? PRICE_AXIS_MAP[yAxis] : '';
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex max-w-full items-start gap-1">
        <div className={FRAME}>
          <table className={TABLE}>
            <caption className="sr-only">{`Bảng giá: cột theo ${xName}, hàng theo ${yName}; mỗi ô là đơn giá VNĐ, trống là báo giá riêng`}</caption>
            <thead>
              <tr>
                <th scope="col" className={cn(HEAD, ROW_HEAD, 'z-20 px-3 py-2 text-left align-middle')}>
                  <span className={cn(CAPTION, 'block')}>{`${yName} \\ ${xName}`}</span>
                  <span className="text-xs text-slate-500">(mm)</span>
                </th>
                {state.xs.map((_, i) => (
                  <th key={i} scope="col" className={cn(HEAD, COL)}>
                    <ThresholdCell list={state.xs} index={i} axisLabel={xName} slot="cột" layout="column" readOnly={readOnly} onChange={(v) => setX(i, v)} onRemove={() => removeX(i)} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.ys.map((_, j) => (
                <tr key={j}>
                  <th scope="row" className={cn(HEAD, ROW_HEAD, 'text-left')}>
                    <ThresholdCell list={state.ys} index={j} axisLabel={yName} slot="hàng" layout="row" readOnly={readOnly} onChange={(v) => setY(j, v)} onRemove={() => removeY(j)} />
                  </th>
                  {state.xs.map((__, i) => (
                    <td key={i} className={cn(BODY, COL)}>
                      <PriceCell
                        value={state.cells[cellKey(i, j)] ?? ''}
                        label={`Giá: ${xName} cột ${i + 1}, ${yName} hàng ${j + 1}`}
                        allowNegative={allowNegative}
                        readOnly={readOnly}
                        onChange={(v) => setCell(i, j, v)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly && <AddRoundButton label="Thêm cột ngưỡng" onClick={addX} className="mt-4" />}
      </div>
      {!readOnly && <AddTextButton label="Thêm hàng ngưỡng" onClick={addY} />}
    </div>
  );
}
