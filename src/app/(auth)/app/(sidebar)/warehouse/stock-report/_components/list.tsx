'use client';

import { Fragment, useState } from 'react';
import { num } from '@/components/warehouse/utils/format';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseStockReportFigures, WarehouseStockReportRow } from '@/types';
import { cn } from '@/utils/cn';
import { STOCK_REPORT_COLUMNS } from '../_constants/stock-report.constants';
import { StockReportCards } from './cards';
import { ExpandButton } from './expand-button';
import { ReceiptRows } from './receipt-rows';

const TH = 'px-3 py-3 text-xs font-semibold text-slate-700';
const NUM = 'whitespace-nowrap px-3 py-2 text-right text-sm tabular-nums';

interface Props {
  rows: WarehouseStockReportRow[];
  /** Tổng của toàn bộ vật tư khớp bộ lọc */
  summary: WarehouseStockReportFigures;
  total: number;
  dateFrom: string;
  dateTo: string;
}

// Bảng riêng của báo cáo (không dùng DataTable): cần dòng tổng ở đầu và dòng phiếu con
export function StockReportList({ rows, summary, total, dateFrom, dateTo }: Props) {
  const [openIds, setOpenIds] = useState<number[]>([]);
  const isOpen = (id: number) => openIds.includes(id);
  const toggle = (id: number) => setOpenIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <>
      <div className="hidden overflow-x-auto rounded-block border border-slate-200/80 bg-white lg:block">
        <table className="w-full min-w-[85rem]">
          <caption className="sr-only">Báo cáo nhập - xuất - tồn: số lượng và giá trị theo từng mặt hàng.</caption>
          <thead className="bg-primary/10">
            <tr>
              <th scope="col" className={cn(TH, 'pl-12 text-left')}>
                Mã hàng
              </th>
              <th scope="col" className={cn(TH, 'min-w-48 text-left')}>
                Tên hàng
              </th>
              <th scope="col" className={cn(TH, 'min-w-40 text-left')}>
                Nhóm / Hãng
              </th>
              {STOCK_REPORT_COLUMNS.map((c) => (
                <th key={c.key} scope="col" className={cn(TH, 'whitespace-nowrap text-right')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="border-b border-slate-200 bg-slate-100 font-semibold text-slate-900">
            <tr>
              <th scope="row" colSpan={3} className="px-3 py-3 text-left text-sm font-semibold">
                SL mặt hàng: {num(total)}
              </th>
              {STOCK_REPORT_COLUMNS.map((c) => (
                <td key={c.key} className={NUM}>
                  {c.format(summary[c.key])}
                </td>
              ))}
            </tr>
          </tbody>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <Fragment key={r.itemId}>
                <tr className="text-slate-700">
                  <td className="py-1 pl-1 pr-3">
                    <div className="flex items-center gap-1">
                      <ExpandButton open={isOpen(r.itemId)} itemCode={r.itemCode} onClick={() => toggle(r.itemId)} />
                      <span className="whitespace-nowrap text-sm font-semibold text-primary">{r.itemCode}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-sm text-slate-900 [overflow-wrap:anywhere]">
                    {r.itemName} ({toDisplayUnit(r.unit)})
                  </td>
                  <td className="px-3 py-2 text-sm [overflow-wrap:anywhere]">
                    <span className="block text-slate-700">{r.categoryName ?? '–'}</span>
                    {r.brandName && <span className="block text-xs text-slate-500">{r.brandName}</span>}
                  </td>
                  {STOCK_REPORT_COLUMNS.map((c) => (
                    <td key={c.key} className={NUM}>
                      {c.format(r[c.key])}
                    </td>
                  ))}
                </tr>
                {isOpen(r.itemId) && <ReceiptRows itemId={r.itemId} dateFrom={dateFrom} dateTo={dateTo} />}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <StockReportCards
        rows={rows}
        summary={summary}
        total={total}
        dateFrom={dateFrom}
        dateTo={dateTo}
        isOpen={isOpen}
        onToggle={toggle}
      />
    </>
  );
}
