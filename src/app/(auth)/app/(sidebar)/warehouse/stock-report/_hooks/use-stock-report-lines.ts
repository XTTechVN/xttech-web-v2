import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getWarehouseStockReportLines } from '@/actions';

const PAGE_SIZE = 50;

// Chỉ gắn vào component của dòng đang mở nên API chỉ được gọi sau khi bấm "+"
export function useStockReportLines(itemId: number, dateFrom: string, dateTo: string) {
  const query = useInfiniteQuery({
    queryKey: ['warehouse', 'stock-report-lines', itemId, dateFrom, dateTo],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getWarehouseStockReportLines(itemId, { dateFrom, dateTo, limit: PAGE_SIZE, offset: pageParam }),
    getNextPageParam: (last) => (last.meta.next ? last.meta.offset + last.meta.limit : undefined),
    staleTime: 0,
  });
  const lines = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  return { query, lines };
}
