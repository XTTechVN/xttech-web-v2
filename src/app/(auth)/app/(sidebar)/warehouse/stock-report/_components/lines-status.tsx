import { Loader2 } from 'lucide-react';
import { Button } from '@/components-remake';
import type { useStockReportLines } from '../_hooks/use-stock-report-lines';

interface Props {
  query: ReturnType<typeof useStockReportLines>['query'];
  count: number;
}

// Đang tải, lỗi, trống và "Xem thêm phiếu" của phần chi tiết một mặt hàng
export function LinesStatus({ query, count }: Props) {
  if (query.isPending) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        Đang tải phiếu...
      </p>
    );
  }
  if (query.isLoadingError) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="alert" className="text-sm text-red-600">
          Không tải được phiếu.
        </p>
        <Button variant="outline" onClick={() => query.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }
  if (count === 0) return <p className="text-sm text-slate-500">Không có phiếu nhập, xuất trong kỳ</p>;
  if (!query.hasNextPage) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
        Xem thêm phiếu
      </Button>
      {query.isFetchNextPageError && (
        <p role="alert" className="text-xs text-red-600">
          Không tải thêm được phiếu, hãy thử lại.
        </p>
      )}
    </div>
  );
}
