'use client';

import { Alert } from '@/components';
import { Button, TabState } from '@/components-remake';
import { useStockCountSheet } from '../_hooks/use-stock-count-sheet';
import { StockCountFooter } from './stock-count-footer';
import { StockCountImportErrors, StockCountResult } from './stock-count-notices';
import { StockCountTable } from './stock-count-table';
import { StockCountToolbar } from './stock-count-toolbar';

export function StockCountSheet() {
  const sheet = useStockCountSheet();
  const { rows, visible, query } = sheet;
  const emptyText = sheet.itemCount > 0 ? 'Không có mặt hàng khớp bộ lọc.' : 'Kho chưa có mặt hàng.';

  return (
    <>
      <Alert variant="warning">
        Duyệt hoặc hủy hết phiếu nhập, xuất đang chờ trước khi đếm, nếu không hàng sẽ bị tính hai lần. Chỉ dòng có nhập số và khác tồn mới
        được ghi.
      </Alert>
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
      <StockCountFooter sheet={sheet} />
    </>
  );
}
