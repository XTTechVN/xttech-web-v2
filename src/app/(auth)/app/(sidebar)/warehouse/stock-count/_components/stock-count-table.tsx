import { DataTable, type Column } from '@/components-remake';
import { StockCountDiff, type StockCountLine } from '@/components/warehouse/stock-count';
import { num } from '@/components/warehouse/utils/format';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';
import { CountCell, ItemCell, NoteCell, PriceCell } from './stock-count-cells';

interface Props {
  rows: StockCountLine[];
  sheet: StockCountSheetState;
}

// Bảng nhập số đếm (desktop) và thẻ (mobile); dòng có tồn đã đổi được tô vàng
export function StockCountTable({ rows, sheet }: Props) {
  const { pending: disabled, patch: onPatch, discard: onDiscard } = sheet;
  const cellProps = (line: StockCountLine) => ({ line, disabled, onPatch });

  const columns: Column<StockCountLine>[] = [
    { key: 'item', header: 'Mặt hàng', render: (l) => <ItemCell line={l} disabled={disabled} onDiscard={onDiscard} /> },
    {
      key: 'stock',
      header: 'Tồn hệ thống',
      colClassName: 'w-28',
      className: 'text-right tabular-nums',
      render: (l) => `${num(l.item.currentStock)} ${toDisplayUnit(l.item.unit)}`,
    },
    { key: 'reserved', header: 'Giữ chỗ', colClassName: 'w-20', className: 'text-right tabular-nums', render: (l) => num(l.item.reservedQty) },
    { key: 'counted', header: 'Số thực tế', colClassName: 'w-36', render: (l) => <CountCell {...cellProps(l)} /> },
    { key: 'diff', header: 'Chênh lệch', colClassName: 'w-28', className: 'text-right', render: (l) => <StockCountDiff diff={l.diff} /> },
    { key: 'price', header: 'Đơn giá', colClassName: 'w-40', render: (l) => <PriceCell {...cellProps(l)} /> },
    { key: 'note', header: 'Ghi chú', colClassName: 'w-48', render: (l) => <NoteCell {...cellProps(l)} /> },
  ];

  return (
    <div className="[&_li:has([data-stale])]:bg-amber-50 [&_tr:has([data-stale])]:bg-amber-50">
      <DataTable
        caption="Bảng nhập số đếm thực tế của các mặt hàng trong kho"
        rows={rows}
        rowKey={(l) => l.item.id}
        columns={columns}
        tableClassName="min-w-[68rem]"
        card={(l) => (
          <div className="flex flex-col gap-2">
            <ItemCell line={l} disabled={disabled} onDiscard={onDiscard} />
            <p className="text-xs tabular-nums text-slate-500">
              Tồn {num(l.item.currentStock)} {toDisplayUnit(l.item.unit)} · Giữ chỗ {num(l.item.reservedQty)}
            </p>
            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2">
              <div>
                <span className="mb-1 block text-xs text-slate-500">Số thực tế</span>
                <CountCell {...cellProps(l)} />
              </div>
              <div>
                <span className="mb-1 block text-xs text-slate-500">Chênh lệch</span>
                <StockCountDiff diff={l.diff} />
              </div>
              <div>
                <span className="mb-1 block text-xs text-slate-500">Đơn giá</span>
                <PriceCell {...cellProps(l)} />
              </div>
              <div>
                <span className="mb-1 block text-xs text-slate-500">Ghi chú</span>
                <NoteCell {...cellProps(l)} />
              </div>
            </div>
          </div>
        )}
      />
    </div>
  );
}
