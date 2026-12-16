'use client';

import React from 'react';
import { getExcelColLabel, type ExcelSheet } from './excel-sheet-data';

interface ExcelSheetTableProps {
  sheet: ExcelSheet;
  displayRows: { row: unknown[]; n: number }[];
  totalFiltered: number;
  hasSearch: boolean;
  canShowMore: boolean;
  shownCount: number;
  /** Số hàng sẽ thêm khi bấm "Xem thêm" */
  nextBatch: number;
  onShowMore: () => void;
}

/** Bảng dữ liệu một sheet: tiêu đề cột và cột số dòng dính khi cuộn, nút "Xem thêm" theo đợt. */
export const ExcelSheetTable: React.FC<ExcelSheetTableProps> = ({
  sheet,
  displayRows,
  totalFiltered,
  hasSearch,
  canShowMore,
  shownCount,
  nextBatch,
  onShowMore,
}) => (
  <div className="flex-1 min-h-0 w-full overflow-auto overscroll-contain bg-slate-50 select-text relative">
    <table className="border-collapse w-full bg-white text-xs">
      <thead>
        <tr className="bg-slate-100 text-slate-600 border-b border-slate-300">
          <th className="sticky top-0 left-0 z-20 bg-slate-200 border-r border-b border-slate-300 px-2.5 py-1.5 text-center font-mono text-[11px] text-slate-500 w-12 min-w-12 select-none">
            #
          </th>
          {Array.from({ length: sheet.maxCols }).map((_, colIdx) => (
            <th
              key={colIdx}
              scope="col"
              className="sticky top-0 z-10 bg-slate-100 border-r border-b border-slate-300 px-3 py-1.5 text-center font-mono text-[11px] text-slate-600 font-semibold min-w-24 whitespace-nowrap select-none"
            >
              {getExcelColLabel(colIdx)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {displayRows.length === 0 ? (
          <tr>
            <td colSpan={sheet.maxCols + 1} className="py-16 text-center text-slate-400 italic text-xs">
              {hasSearch ? 'Không tìm thấy dữ liệu phù hợp với từ khóa.' : 'Bảng tính này không có dữ liệu.'}
            </td>
          </tr>
        ) : (
          displayRows.map(({ row, n }) => (
            <tr key={n} className="md:hover:bg-emerald-50/50 border-b border-slate-200">
              <td className="sticky left-0 z-10 bg-slate-100 border-r border-slate-300 px-2 py-1 text-center font-mono tabular-nums text-[11px] text-slate-500 font-medium select-none">
                {n}
              </td>
              {Array.from({ length: sheet.maxCols }).map((_, colIdx) => {
                const cellValue = row[colIdx];
                const isNum = typeof cellValue === 'number';
                const strVal = cellValue !== undefined && cellValue !== null ? String(cellValue) : '';
                return (
                  <td
                    key={colIdx}
                    className={`border-r border-slate-200 px-3 py-1.5 text-slate-800 whitespace-nowrap max-w-xs truncate ${
                      isNum ? 'text-right font-mono tabular-nums' : 'text-left'
                    }`}
                    title={strVal}
                  >
                    {strVal}
                  </td>
                );
              })}
            </tr>
          ))
        )}
      </tbody>
    </table>
    {canShowMore && (
      <div className="sticky left-0 flex items-center justify-center gap-3 p-3 text-xs text-slate-500 bg-white border-t border-slate-200">
        <span className="tabular-nums">
          {shownCount}/{totalFiltered} dòng
        </span>
        <button
          type="button"
          onClick={onShowMore}
          className="h-9 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold active:bg-slate-100 md:hover:bg-slate-100 cursor-pointer"
        >
          Xem thêm {nextBatch} hàng
        </button>
      </div>
    )}
  </div>
);
