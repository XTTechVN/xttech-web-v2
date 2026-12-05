'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ExcelRowAction } from '@/types';

export type ExcelRowFilterTab = 'ALL' | ExcelRowAction;

/** Lọc theo tab và phân trang bảng xem trước import Excel. `rows` luôn là toàn bộ dữ liệu. */
export function useExcelRowPages<T extends { rowIndex: number; action: ExcelRowAction }>(
  rows: T[],
  pageSize = 50,
) {
  const [filterTab, setFilterTab] = useState<ExcelRowFilterTab>('ALL');
  // Chụp danh sách dòng tại lúc bấm tab: dòng đang sửa không biến mất khi đổi trạng thái
  const [keptIds, setKeptIds] = useState<ReadonlySet<number> | null>(null);
  const [requestedPage, setPage] = useState(1);

  const filteredRows = useMemo(
    () => (keptIds ? rows.filter((r) => keptIds.has(r.rowIndex)) : rows),
    [rows, keptIds],
  );

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const page = Math.min(requestedPage, pageCount);

  const pageRows = useMemo(
    () => filteredRows.slice((page - 1) * pageSize, page * pageSize),
    [filteredRows, page, pageSize],
  );

  const selectTab = (tab: ExcelRowFilterTab) => {
    setFilterTab(tab);
    setKeptIds(
      tab === 'ALL' ? null : new Set(rows.filter((r) => r.action === tab).map((r) => r.rowIndex)),
    );
    setPage(1);
  };

  const reset = useCallback(() => {
    setFilterTab('ALL');
    setKeptIds(null);
    setPage(1);
  }, []);

  /** Gọi khi thêm 1 dòng vào cuối: về tab Tất cả, trang cuối. */
  const showAppended = () => {
    setFilterTab('ALL');
    setKeptIds(null);
    setPage(Math.ceil((rows.length + 1) / pageSize));
  };

  return { filterTab, selectTab, filteredRows, pageRows, page, pageCount, setPage, reset, showAppended };
}
