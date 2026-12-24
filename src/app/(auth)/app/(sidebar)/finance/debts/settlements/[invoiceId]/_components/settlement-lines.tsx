'use client';

import { useState } from 'react';
import { Link2, Replace } from 'lucide-react';
import { Button, DataTable, Tag, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import type { LineView } from './settlement-form';

interface Props {
  views: LineView[];
  editable: boolean;
  onChangeSource: (lineId: number) => void;
  onMap: () => void;
  /** Nhà cung cấp có đơn kính chọn được */
  hasGlass: boolean;
}

const num = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 3 });
const needsAttention = (v: LineView) => v.needsMatching && (!v.matched || v.variance !== 0 || v.overTolerance);

function Names({ view }: { view: LineView }) {
  const stock = view.sources.filter((s) => s.glassOrderId === null);
  const names = [...new Set(stock.map((s) => s.itemName))];
  let stockName =
    names.length > 1 ? `${names[0]} và ${names.length - 1} vật tư khác` : (view.line.warehouseItemName ?? names[0]);
  if (view.glassAmount !== null) stockName = names.length ? `${stockName} và đơn đặt kính` : 'Đơn đặt kính';
  const codes = [...new Set(view.sources.map((s) => s.sourceCode))];
  return (
    <div className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
      <span className="font-semibold text-slate-900">{view.line.itemName}</span>
      <span className="text-xs text-slate-600">
        → {stockName ?? (view.line.matchByAmount ? 'Khớp theo tiền, chọn cả phiếu' : 'Chưa ghép vật tư kho')}
      </span>
      {codes.length > 0 && <span className="font-mono text-xs text-slate-500">{codes.join(', ')}</span>}
    </div>
  );
}

function Quantities({ view }: { view: LineView }) {
  const { line } = view;
  const invoiceQty = line.remainingQuantity ?? line.quantity;
  return (
    <div className="flex flex-col gap-0.5 whitespace-nowrap text-sm tabular-nums">
      <span>Hóa đơn: {invoiceQty === null ? '–' : `${num(invoiceQty)} ${line.unitText ?? ''}`}</span>
      {(view.glassAmount === null || view.receiptQuantity > 0) && (
        <span className={cn(view.needsMatching && !view.matched && 'font-medium text-amber-700')}>
          Kho: {view.sources.length ? `${num(view.receiptQuantity)} ${view.unit ? toDisplayUnit(view.unit) : ''}` : 'chưa chọn'}
        </span>
      )}
      {view.glassAmount !== null && (
        <span className={cn(view.needsMatching && !view.matched && 'font-medium text-amber-700')}>
          {`Đơn kính: ${view.sources.filter((s) => s.glassOrderId !== null).length} đơn · ${formatCurrency(view.glassAmount)}`}
        </span>
      )}
      {view.progress && <span className="whitespace-normal font-medium text-amber-700">{view.progress}</span>}
    </div>
  );
}

function Variance({ view }: { view: LineView }) {
  if (view.variance === 0) return <span className="text-slate-400">–</span>;
  return (
    <span className={cn('font-medium tabular-nums', view.overTolerance ? 'text-red-600' : 'text-slate-900')}>
      {view.variance > 0 ? '+' : ''}
      {formatCurrency(view.variance)}
    </span>
  );
}

export function SettlementLines({ views, editable, onChangeSource, onMap, hasGlass }: Props) {
  const [showAll, setShowAll] = useState(false);
  const attention = views.filter(needsAttention);
  const rows = showAll ? views : attention;

  const action = (view: LineView) => {
    if (!view.needsMatching) return <Tag>{view.line.disposition === 'stock' ? 'Đã khớp trước đó' : 'Không cần khớp kho'}</Tag>;
    if (!editable) return null;
    const change = (
      <Button variant="outline" icon={<Replace size={16} />} onClick={() => onChangeSource(view.line.id)}>
        {view.needsMapping ? 'Chọn đơn kính' : hasGlass ? 'Đổi nguồn' : 'Đổi phiếu'}
      </Button>
    );
    if (!view.needsMapping) return change;
    return (
      <span className="inline-flex flex-wrap justify-end gap-2">
        <Button variant="outline" icon={<Link2 size={16} />} onClick={onMap}>
          Ghép mã
        </Button>
        {hasGlass && change}
      </span>
    );
  };

  const columns: Column<LineView>[] = [
    { key: 'name', header: 'Hàng trên hóa đơn → trong kho', render: (v) => <Names view={v} /> },
    { key: 'quantity', header: 'SL hóa đơn / SL kho', render: (v) => <Quantities view={v} /> },
    { key: 'variance', header: 'Tiền lệch', className: MONEY_COL, render: (v) => <Variance view={v} /> },
    { key: 'action', header: 'Thao tác', className: 'text-right', render: action },
  ];

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Hàng hóa</h2>
        {views.length > attention.length && (
          <Button variant="outline" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Chỉ dòng cần xử lý' : `Xem tất cả (${views.length})`}
          </Button>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-block border border-slate-200/80 bg-white p-4 text-sm text-slate-600">Không có dòng nào cần xử lý.</p>
      ) : (
        <DataTable
          caption="Dòng hàng cần đối chiếu"
          rows={rows}
          rowKey={(v) => v.line.id}
          columns={columns}
          card={(v) => (
            <div className="flex flex-col gap-2">
              <Names view={v} />
              <Quantities view={v} />
              {v.variance !== 0 && (
                <span className="text-sm">
                  Tiền lệch: <Variance view={v} />
                </span>
              )}
            </div>
          )}
          cardActions={action}
        />
      )}
    </section>
  );
}
