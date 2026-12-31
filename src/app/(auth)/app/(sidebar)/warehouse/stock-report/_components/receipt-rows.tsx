import { formatReceiptDate, STOCK_REPORT_COLUMNS } from '../_constants/stock-report.constants';
import { useStockReportLines } from '../_hooks/use-stock-report-lines';
import { LinesStatus } from './lines-status';

interface Props {
  itemId: number;
  dateFrom: string;
  dateTo: string;
}

const CELL = 'px-3 py-2 text-xs text-slate-600';

/** Dòng phiếu của bảng desktop, thẳng cột với dòng mặt hàng */
export function ReceiptRows({ itemId, dateFrom, dateTo }: Props) {
  const { query, lines } = useStockReportLines(itemId, dateFrom, dateTo);
  return (
    <>
      {lines.map((l) => (
        <tr key={l.receiptId} className="bg-slate-50/60">
          <td className={`${CELL} whitespace-nowrap pl-12 font-medium text-slate-700`}>{l.receiptCode}</td>
          <td className={`${CELL} tabular-nums`}>{formatReceiptDate(l.occurredAt)}</td>
          <td />
          {STOCK_REPORT_COLUMNS.map((c) => (
            <td key={c.key} className={`${CELL} whitespace-nowrap text-right tabular-nums`}>
              {c.format(l[c.key])}
            </td>
          ))}
        </tr>
      ))}
      {(lines.length === 0 || query.hasNextPage) && (
        <tr className="bg-slate-50/60">
          <td colSpan={STOCK_REPORT_COLUMNS.length + 3} className="py-2 pl-12 pr-3">
            <LinesStatus query={query} count={lines.length} />
          </td>
        </tr>
      )}
    </>
  );
}
