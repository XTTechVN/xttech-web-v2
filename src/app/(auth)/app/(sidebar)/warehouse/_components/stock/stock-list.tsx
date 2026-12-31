'use client';

import { WAREHOUSE_CATALOG_STATE_MAP, WAREHOUSE_ITEM_TYPE_MAP } from '@/config';
import { Tag } from '@/components-remake';
import type { WarehouseItem } from '@/types';
import { getItemColorLabel, getItemGroupName } from '@/components/warehouse/utils/catalog-info';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { DataTable, type Column } from '@/components-remake';
import { cn } from '@/utils/cn';
import { money, num } from '../format';

export const isLow = (i: WarehouseItem) => i.isLowStock || i.availableStock <= i.minStockLevel;

const status = (i: WarehouseItem) => (isLow(i) ? <Tag tone="red">Sắp hết hàng</Tag> : <Tag tone="green">Đủ tồn kho</Tag>);

// Nhóm phụ kiện hoặc hệ nhôm; chưa có thì hiện loại mặt hàng
const groupLabel = (i: WarehouseItem) => getItemGroupName(i) ?? WAREHOUSE_ITEM_TYPE_MAP[i.itemType] ?? i.itemType;
const missingGroupLabel = (i: WarehouseItem) =>
  i.itemType === 'profile' ? 'Chưa có hệ nhôm' : i.catalogState === 'unlinked' ? WAREHOUSE_CATALOG_STATE_MAP.unlinked : 'Chưa có nhóm';

const CELL = 'px-3 py-2.5';
const NUM = `${CELL} whitespace-nowrap text-right tabular-nums`;
// Cột chỉ tách riêng khi màn đủ rộng (từ 1536px); hẹp hơn thì gộp vào cột Mặt hàng / Nhóm
const ROOMY = 'hidden 2xl:table-cell';

const COLUMNS: Column<WarehouseItem>[] = [
  {
    key: 'name',
    header: 'Mặt hàng',
    className: `${CELL} w-[26%] max-w-0`,
    render: (i) => {
      const color = getItemColorLabel(i);
      return (
        <>
          <span className="line-clamp-2 break-words text-sm font-semibold text-slate-900" title={i.itemName}>
            {i.itemName}
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <Tag tone="blue" className="flex-none">
              {i.itemCode}
            </Tag>
            {color && (
              <Tag tone="amber" className="flex-none 2xl:hidden">
                {color}
              </Tag>
            )}
            {i.specification && (
              <span className="min-w-0 truncate text-xs text-slate-500" title={i.specification}>
                {i.specification}
              </span>
            )}
          </span>
        </>
      );
    },
  },
  {
    key: 'group',
    header: 'Nhóm / Hệ',
    className: `${CELL} max-w-52`,
    render: (i) => {
      const group = getItemGroupName(i);
      return (
        <>
          <span className={cn('block truncate', group ? 'font-medium text-slate-800' : 'text-amber-700')} title={group ?? undefined}>
            {group ?? missingGroupLabel(i)}
          </span>
          <span className="block truncate text-xs text-slate-400">
            {WAREHOUSE_ITEM_TYPE_MAP[i.itemType] ?? i.itemType}
            {i.catalogState === 'removed' && ` · ${WAREHOUSE_CATALOG_STATE_MAP.removed}`}
          </span>
          {i.brandName && (
            <Tag tone="violet" className="mt-0.5 2xl:hidden">
              {i.brandName}
            </Tag>
          )}
        </>
      );
    },
  },
  {
    key: 'brand',
    header: 'Hãng',
    className: `${CELL} ${ROOMY} max-w-32`,
    render: (i) => (i.brandName ? <Tag tone="violet">{i.brandName}</Tag> : '–'),
  },
  {
    key: 'color',
    header: 'Màu',
    className: `${CELL} ${ROOMY} max-w-32`,
    render: (i) => {
      const color = getItemColorLabel(i);
      return color ? <Tag tone="amber">{color}</Tag> : '–';
    },
  },
  { key: 'stock', header: 'Tồn thực tế', className: NUM, render: (i) => `${num(i.currentStock)} ${toDisplayUnit(i.unit)}` },
  { key: 'reserved', header: 'Giữ chỗ', className: NUM, wide: true, render: (i) => num(i.reservedQty) },
  { key: 'avail', header: 'Khả dụng', className: `${NUM} font-semibold text-slate-900`, render: (i) => num(i.availableStock) },
  { key: 'min', header: 'Định mức', className: NUM, wide: true, render: (i) => num(i.minStockLevel) },
  { key: 'cost', header: 'Giá vốn', className: NUM, wide: true, render: (i) => money(i.costPrice) },
  {
    key: 'loc',
    header: 'Vị trí',
    className: `${CELL} ${ROOMY} max-w-36 truncate`,
    render: (i) => <span title={i.location ?? undefined}>{i.location || '–'}</span>,
  },
  { key: 'status', header: 'Trạng thái', className: `${CELL} whitespace-nowrap`, render: status },
];

interface Props {
  rows: WarehouseItem[];
  onOpen: (i: WarehouseItem) => void;
}

export function StockList({ rows, onOpen }: Props) {
  return (
    <DataTable
      caption="Danh sách mặt hàng trong kho. Bấm vào một dòng để xem chi tiết."
      rows={rows}
      rowKey={(i) => i.id}
      columns={COLUMNS}
      onOpen={onOpen}
      stickyHead
      card={(i) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{i.itemName}</p>
            <span className="flex-none">{status(i)}</span>
          </div>
          <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
            <Tag tone="blue">{i.itemCode}</Tag>
            <Tag>{groupLabel(i)}</Tag>
            {i.brandName && <Tag tone="violet">{i.brandName}</Tag>}
            {i.colorName && <Tag tone="amber">{getItemColorLabel(i) ?? i.colorName}</Tag>}
          </p>
          <p className="text-xs text-slate-500">
            Khả dụng <strong className="font-semibold text-slate-900">{num(i.availableStock)}</strong> {toDisplayUnit(i.unit)} · Tồn{' '}
            {num(i.currentStock)}
            {i.reservedQty > 0 && ` · Giữ chỗ ${num(i.reservedQty)}`}
          </p>
        </div>
      )}
    />
  );
}
