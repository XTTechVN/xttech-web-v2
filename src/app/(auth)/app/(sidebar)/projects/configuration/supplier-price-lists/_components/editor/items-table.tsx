'use client';

import { Plus } from 'lucide-react';
import { Button, DataTable, Tag, TabState, type Column } from '@/components-remake';
import { getPriceUnitLabel, PRICE_APPLIES_SCOPE_MAP, PRICE_APPLY_MODE_MAP, PRICE_ITEM_CATEGORY_MAP, SUPPLIER_PRODUCT_TYPE_MAP } from '@/config';
import type { PriceItemKind, SupplierPriceItem } from '@/types';

interface Row {
  item: SupplierPriceItem;
  /** Chỉ số trong danh sách mục đầy đủ của bảng giá */
  index: number;
}

interface Props {
  items: SupplierPriceItem[];
  kind: PriceItemKind;
  canAdd: boolean;
  onOpen: (index: number) => void;
  onAdd: () => void;
}

const typeLabel = (it: SupplierPriceItem) =>
  it.kind === 'base'
    ? it.productType
      ? SUPPLIER_PRODUCT_TYPE_MAP[it.productType]
      : '–'
    : it.category
      ? PRICE_ITEM_CATEGORY_MAP[it.category]
      : '–';

const quoteCount = (it: SupplierPriceItem) => it.tiers.filter((t) => t.price === null).length;

/** "Mọi cửa" hoặc "N mẫu" (+ số tiền tố mã cũ nếu có) */
const scopeLabel = (it: SupplierPriceItem) => {
  if (it.appliesScope === 'all') return PRICE_APPLIES_SCOPE_MAP.all;
  const { supplierDoorIds, codePrefixes } = it.appliesTo;
  const parts = [`${supplierDoorIds.length} mẫu`, ...(codePrefixes.length > 0 ? [`${codePrefixes.length} tiền tố`] : [])];
  return parts.join(' + ');
};

const ItemTags = ({ item }: { item: SupplierPriceItem }) => (
  <>
    <Tag tone="blue">{item.code || 'Chưa có mã'}</Tag>
    <Tag tone="violet">{typeLabel(item)}</Tag>
    {item.applyMode === 'auto' && <Tag tone="teal">{PRICE_APPLY_MODE_MAP.auto}</Tag>}
  </>
);

const COLUMNS: Column<Row>[] = [
  {
    key: 'item',
    header: 'Mục giá',
    className: 'max-w-0',
    render: ({ item }) => (
      <div className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-900" title={item.name}>
          {item.name || 'Chưa đặt tên'}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <ItemTags item={item} />
        </span>
      </div>
    ),
  },
  { key: 'unit', header: 'ĐVT', className: 'w-24', render: ({ item }) => getPriceUnitLabel(item.unit) },
  { key: 'scope', header: 'Áp cho', className: 'w-36 whitespace-nowrap', render: ({ item }) => scopeLabel(item) },
  { key: 'variants', header: 'Biến thể', className: 'w-24 text-right font-mono tabular-nums', wide: true, render: ({ item }) => item.variants.length || '–' },
  { key: 'tiers', header: 'Ô giá', className: 'w-24 text-right font-mono tabular-nums', render: ({ item }) => item.tiers.length },
  {
    key: 'quote',
    header: 'Báo giá riêng',
    className: 'w-32 text-right',
    wide: true,
    render: ({ item }) => (quoteCount(item) > 0 ? <Tag tone="amber">{`${quoteCount(item)} ô`}</Tag> : <span className="text-slate-400">–</span>),
  },
];

// Bảng các mục giá cùng loại (sản phẩm hoặc phát sinh); bấm một dòng để soạn
export function ItemsTable({ items, kind, canAdd, onOpen, onAdd }: Props) {
  const rows: Row[] = items.map((item, index) => ({ item, index })).filter((r) => r.item.kind === kind);
  const label = kind === 'base' ? 'sản phẩm' : 'mục phát sinh';

  return (
    <div className="flex flex-col gap-3 pt-3">
      {canAdd && (
        <div className="flex justify-end">
          <Button icon={<Plus size={16} />} iconOnly="mobile" onClick={onAdd}>
            {kind === 'base' ? 'Thêm sản phẩm' : 'Thêm mục phát sinh'}
          </Button>
        </div>
      )}
      <TabState loading={false} empty={rows.length === 0} emptyText={`Chưa có ${label} nào.`}>
        <DataTable
          caption={`Danh sách ${label} của bảng giá. Bấm vào một dòng để soạn.`}
          rows={rows}
          rowKey={(r) => r.index}
          columns={COLUMNS}
          onOpen={(r) => onOpen(r.index)}
          card={({ item }) => (
            <div className="flex flex-col gap-1.5">
              <p className="truncate text-sm font-semibold text-slate-900">{item.name || 'Chưa đặt tên'}</p>
              <p className="flex flex-wrap items-center gap-1.5">
                <ItemTags item={item} />
              </p>
              <p className="text-xs text-slate-500">
                {getPriceUnitLabel(item.unit)} · {scopeLabel(item)} · {item.tiers.length} ô giá
                {quoteCount(item) > 0 ? ` · ${quoteCount(item)} ô báo giá riêng` : ''}
              </p>
            </div>
          )}
        />
      </TabState>
    </div>
  );
}
