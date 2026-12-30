'use client';

import { flushSync } from 'react-dom';
import { Button, TabState } from '@/components-remake';
import { STOCK_COUNT_VIEW_EMPTY_TEXT } from '../_constants/stock-count.constants';
import { useStockCountSheet } from '../_hooks/use-stock-count-sheet';
import { focusFirstProblem } from '../_utils/stock-count-focus';
import { StockCountFooter } from './stock-count-footer';
import { StockCountImportErrors, StockCountResult } from './stock-count-notices';
import { StockCountTable } from './stock-count-table';
import { StockCountToolbar } from './stock-count-toolbar';

export function StockCountSheet() {
  const sheet = useStockCountSheet();
  const { rows, visible, query, view } = sheet;
  const emptyText =
    sheet.itemCount === 0
      ? 'Kho chưa có mặt hàng.'
      : view !== 'all' && !sheet.search.trim() && !Object.values(sheet.filters).some(Boolean)
        ? STOCK_COUNT_VIEW_EMPTY_TEXT[view]
        : 'Không có mặt hàng khớp bộ lọc.';

  const showProblems = () => {
    // Dựng xong tab "Cần sửa" rồi mới tìm được ô lỗi
    flushSync(sheet.showProblems);
    focusFirstProblem();
  };

  return (
    <>
      {/* --table-head-top: tiêu đề bảng ghim ngay dưới thanh công cụ cao 3.5rem */}
      <div className="flex w-full flex-1 flex-col gap-3 px-4 pb-4 pt-3 [--table-head-top:3.5rem] md:px-6 md:pb-6">
        {sheet.result && <StockCountResult result={sheet.result} onClose={sheet.closeResult} />}
        {sheet.importErrors.length > 0 && <StockCountImportErrors errors={sheet.importErrors} onClose={sheet.closeImportErrors} />}
        <StockCountToolbar sheet={sheet} />
        <TabState
          loading={query.isLoading}
          error={query.isError && !query.data}
          onRetry={() => query.refetch()}
          empty={rows.length === 0}
          emptyText={emptyText}
        >
          <StockCountTable rows={rows.slice(0, visible)} sheet={sheet} />
          {rows.length > visible && (
            <div className="flex justify-center pt-1">
              <Button variant="outline" onClick={sheet.showMore}>
                {`Xem thêm (${rows.length - visible})`}
              </Button>
            </div>
          )}
        </TabState>
      </div>
      <StockCountFooter sheet={sheet} onShowProblems={showProblems} />
    </>
  );
}
