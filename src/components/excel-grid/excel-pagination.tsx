'use client';

import React, { useRef } from 'react';
import { TablePagination } from '@/components/table/table-pagination';

interface ExcelPaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

/** Phân trang đặt dưới bảng xem trước; đổi trang thì cuộn về đầu khối chứa bảng. */
export function ExcelPagination({ page, pageCount, onPageChange }: ExcelPaginationProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  if (pageCount <= 1) return null;

  return (
    <div ref={ref} className="border-t border-slate-200 px-3 py-2">
      <TablePagination
        currentPage={page}
        totalPages={pageCount}
        pageSize={50}
        hideRowPerPage
        onPageSizeChange={() => undefined}
        onPageChange={(nextPage) => {
          ref.current?.parentElement?.scrollIntoView({ block: 'start' });
          onPageChange(nextPage);
        }}
      />
    </div>
  );
}
