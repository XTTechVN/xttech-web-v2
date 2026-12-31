import { num } from '@/components/warehouse/utils/format';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseStockReportFigures, WarehouseStockReportRow } from '@/types';
import { formatReceiptDate, STOCK_REPORT_COLUMNS } from '../_constants/stock-report.constants';
import { useStockReportLines } from '../_hooks/use-stock-report-lines';
import { ExpandButton } from './expand-button';
import { LinesStatus } from './lines-status';

function Figures({ data }: { data: WarehouseStockReportFigures }) {
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 tabular-nums">
      {STOCK_REPORT_COLUMNS.map((c) => (
        <div key={c.key} className="min-w-0 [overflow-wrap:anywhere]">
          <dt className="text-xs text-slate-500">{c.header}</dt>
          <dd className="text-sm font-medium text-slate-900">{c.format(data[c.key])}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReceiptCards({ itemId, dateFrom, dateTo }: { itemId: number; dateFrom: string; dateTo: string }) {
  const { query, lines } = useStockReportLines(itemId, dateFrom, dateTo);
  return (
    <div className="border-t border-slate-100 bg-slate-50 px-3">
      <ul className="divide-y divide-slate-200/80">
        {lines.map((l) => (
          <li key={l.receiptId} className="py-2">
            <p className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
              <span className="font-semibold text-slate-700 [overflow-wrap:anywhere]">{l.receiptCode}</span>
              <span className="tabular-nums text-slate-500">{formatReceiptDate(l.occurredAt)}</span>
            </p>
            <Figures data={l} />
          </li>
        ))}
      </ul>
      {(lines.length === 0 || query.hasNextPage) && (
        <div className="py-2">
          <LinesStatus query={query} count={lines.length} />
        </div>
      )}
    </div>
  );
}

interface Props {
  rows: WarehouseStockReportRow[];
  summary: WarehouseStockReportFigures;
  total: number;
  dateFrom: string;
  dateTo: string;
  isOpen: (itemId: number) => boolean;
  onToggle: (itemId: number) => void;
}

/** Dưới 1024px: khối tổng nằm trên danh sách thẻ */
export function StockReportCards({ rows, summary, total, dateFrom, dateTo, isOpen, onToggle }: Props) {
  return (
    <div className="flex flex-col gap-2 lg:hidden">
      <div className="rounded-block border border-slate-200/80 bg-slate-100 p-3">
        <p className="mb-2 text-sm font-semibold text-slate-900">SL mặt hàng: {num(total)}</p>
        <Figures data={summary} />
      </div>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80 bg-white">
        {rows.map((r) => (
          <li key={r.itemId}>
            <div className="px-3 pb-3 pt-1">
              <div className="-ml-2 flex items-center gap-1">
                <ExpandButton open={isOpen(r.itemId)} itemCode={r.itemCode} onClick={() => onToggle(r.itemId)} />
                <span className="min-w-0 text-sm font-semibold text-primary [overflow-wrap:anywhere]">{r.itemCode}</span>
              </div>
              <p className="text-sm text-slate-900 [overflow-wrap:anywhere]">
                {r.itemName} ({toDisplayUnit(r.unit)})
              </p>
              <p className="mb-2 text-xs text-slate-500 [overflow-wrap:anywhere]">{[r.categoryName, r.brandName].filter(Boolean).join(' · ')}</p>
              <Figures data={r} />
            </div>
            {isOpen(r.itemId) && <ReceiptCards itemId={r.itemId} dateFrom={dateFrom} dateTo={dateTo} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
