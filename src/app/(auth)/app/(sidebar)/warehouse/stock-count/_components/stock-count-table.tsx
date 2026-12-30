'use client';

import { DataTable, type Column } from '@/components-remake';
import type { StockCountLine } from '@/components/warehouse/stock-count';
import { num } from '@/components/warehouse/utils/format';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';
import { CountCell, DiffCell, ItemCell, NoteCell } from './stock-count-cells';
import { PriceCell } from './stock-count-price-cell';

interface Props {
  rows: StockCountLine[];
  sheet: StockCountSheetState;
}

// Tô dòng có tồn đã đổi và kẻ vạch trái theo trạng thái, dựa vào data-* của ô tên
const ROW_STATE = [
  '[&_li:has([data-stale])]:bg-amber-50 [&_tr:has([data-stale])]:bg-amber-50',
  '[&_li:has([data-tone=up])]:shadow-[inset_3px_0_0_#10b981] [&_tr:has([data-tone=up])>td:first-child]:shadow-[inset_3px_0_0_#10b981]',
  '[&_li:has([data-tone=down])]:shadow-[inset_3px_0_0_#ef4444] [&_tr:has([data-tone=down])>td:first-child]:shadow-[inset_3px_0_0_#ef4444]',
  '[&_li:has([data-tone=warn])]:shadow-[inset_3px_0_0_#f59e0b] [&_tr:has([data-tone=warn])>td:first-child]:shadow-[inset_3px_0_0_#f59e0b]',
].join(' ');

// Bảng nhập số đếm (desktop) và thẻ (mobile)
export function StockCountTable({ rows, sheet }: Props) {
  const { pending: disabled, patch: onPatch, discard: onDiscard, brandOf } = sheet;
  const cellProps = (line: StockCountLine) => ({ line, disabled, onPatch });
  const itemProps = (l: StockCountLine) => ({ line: l, brand: brandOf(l.item.id), disabled, onDiscard });
  const stockText = (l: StockCountLine) => `${num(l.item.currentStock)} ${toDisplayUnit(l.item.unit)}`;
  const reservedText = (l: StockCountLine) =>
    l.item.reservedQty > 0 && <span className="block text-xs text-slate-500">giữ {num(l.item.reservedQty)}</span>;

  // Ở 1024px bảng chỉ còn khoảng 740px: cột hẹp, không cuộn ngang
  const columns: Column<StockCountLine>[] = [
    {
      key: 'item',
      header: 'Mặt hàng',
      colClassName: 'w-[28%]',
      className: 'py-1.5 align-top',
      render: (l) => <ItemCell {...itemProps(l)} />,
    },
    {
      key: 'stock',
      header: 'Tồn',
      colClassName: 'w-20 xl:w-28 2xl:w-32',
      className: 'px-2 py-1.5 text-right align-top tabular-nums',
      render: (l) => (
        <div className="pt-2">
          {stockText(l)}
          {reservedText(l)}
        </div>
      ),
    },
    {
      key: 'counted',
      header: 'Đếm được',
      colClassName: 'w-24 xl:w-36 2xl:w-40',
      className: 'px-2 py-1.5 text-right align-top',
      render: (l) => <CountCell {...cellProps(l)} />,
    },
    {
      key: 'diff',
      header: 'Lệch',
      colClassName: 'w-16 xl:w-24 2xl:w-28',
      className: 'px-2 py-1.5 text-right align-top',
      render: (l) => (
        <div className="pt-2">
          <DiffCell diff={l.diff} />
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Giá 1 đơn vị',
      colClassName: 'w-40 xl:w-48 2xl:w-56',
      className: 'px-2 py-1.5 text-right align-top',
      // Không có ô nhập thì chữ hạ xuống ngang với số trong ô bên cạnh
      render: (l) => (
        <div className={l.priceRule?.visible ? undefined : 'pt-2'}>
          <PriceCell {...cellProps(l)} />
        </div>
      ),
    },
    // Không khai độ rộng: cột ghi chú nhận hết phần còn lại
    { key: 'note', header: 'Ghi chú', className: 'px-2 py-1.5 align-top', render: (l) => <NoteCell {...cellProps(l)} /> },
  ];

  return (
    <div className={ROW_STATE}>
      <DataTable
        caption="Bảng nhập số đếm thực tế của các mặt hàng trong kho"
        rows={rows}
        rowKey={(l) => l.item.id}
        columns={columns}
        stickyHead
        card={(l) => (
          <div className="flex flex-col gap-2">
            <ItemCell {...itemProps(l)} />
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,10rem)] items-start gap-3">
              <div className="text-sm tabular-nums text-slate-600">
                Tồn {stockText(l)}
                {reservedText(l)}
                {l.diff != null && (
                  <div className="mt-1">
                    <DiffCell diff={l.diff} />
                  </div>
                )}
              </div>
              <div>
                <CountCell {...cellProps(l)} large />
              </div>
            </div>
            {l.priceRule?.visible ? (
              <div>
                <span className="mb-1 block text-xs text-slate-500">Giá 1 đơn vị</span>
                <PriceCell {...cellProps(l)} />
              </div>
            ) : (
              !!l.diff && l.item.costPrice > 0 && <PriceCell {...cellProps(l)} />
            )}
            <NoteCell {...cellProps(l)} />
          </div>
        )}
      />
    </div>
  );
}
