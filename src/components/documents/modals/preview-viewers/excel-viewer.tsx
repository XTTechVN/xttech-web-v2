'use client';

import React, { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { AlertCircle, Download, Info, Loader2, Search, Table as TableIcon } from 'lucide-react';
import { getSheet, parseWorkbook, type ParsedWorkbook } from './excel-sheet-data';
import { ExcelSheetTable } from './excel-sheet-table';

// Trần số hàng được dựng; hiển thị theo đợt để máy yếu không phải dựng một lần
const MAX_EXCEL_ROWS = 500;
const ROW_BATCH = 100;

interface ExcelViewerProps {
  buffer: ArrayBuffer | null;
  isLoading: boolean;
  error: string | null;
  onDownload: () => void;
}

export const ExcelViewer: React.FC<ExcelViewerProps> = ({
  buffer,
  isLoading,
  error: parentError,
  onDownload,
}) => {
  const [parsed, setParsed] = useState<ParsedWorkbook | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(ROW_BATCH);
  const [isParsing, setIsParsing] = useState(Boolean(buffer));
  const [parseError, setParseError] = useState<string | null>(null);
  const [prevBuffer, setPrevBuffer] = useState<ArrayBuffer | null>(buffer);

  if (buffer !== prevBuffer) {
    setPrevBuffer(buffer);
    setIsParsing(Boolean(buffer));
    setParseError(null);
    setParsed(null);
    setActiveSheetIdx(0);
    setSearch('');
    setLimit(ROW_BATCH);
  }

  useEffect(() => {
    if (!buffer) return;
    let isMounted = true;
    parseWorkbook(buffer)
      .then((result) => {
        if (isMounted) setParsed(result);
      })
      .catch((err: unknown) => {
        if (isMounted) setParseError(err instanceof Error ? err.message : 'Không thể đọc nội dung file Excel trực tiếp.');
      })
      .finally(() => {
        if (isMounted) setIsParsing(false);
      });
    return () => {
      isMounted = false;
    };
  }, [buffer]);

  const sheetNames = parsed?.workbook.SheetNames ?? [];
  const currentSheet = useMemo(
    () => (parsed && activeSheetIdx < sheetNames.length ? getSheet(parsed, activeSheetIdx) : null),
    [parsed, activeSheetIdx, sheetNames.length],
  );

  const deferredSearch = useDeferredValue(search);
  const { filteredRows, totalFiltered } = useMemo(() => {
    if (!currentSheet) return { filteredRows: [], totalFiltered: 0 };
    const all = currentSheet.rows.map((row, i) => ({ row, n: i + 1 }));
    const q = deferredSearch.trim().toLowerCase();
    const hit = q
      ? all.filter(({ row }) => row.some((cell) => String(cell ?? '').toLowerCase().includes(q)))
      : all;
    return { filteredRows: hit, totalFiltered: hit.length };
  }, [currentSheet, deferredSearch]);

  const shownCount = Math.min(limit, MAX_EXCEL_ROWS, totalFiltered);
  const displayRows = filteredRows.slice(0, shownCount);
  const canShowMore = shownCount < Math.min(MAX_EXCEL_ROWS, totalFiltered);
  const isCapped = totalFiltered > MAX_EXCEL_ROWS && !canShowMore;

  const loading = isLoading || isParsing;
  const error = parentError || parseError;

  return (
    <div className="mx-auto w-full h-full max-w-7xl flex flex-col bg-white sm:rounded-xl sm:shadow-2xl sm:border border-slate-800 text-slate-900 overflow-hidden relative">
      {loading && (
        <div className="absolute inset-0 z-20 bg-white/90 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 size={36} className="animate-spin text-emerald-600" />
          <p className="text-xs font-semibold text-slate-800">Đang đọc và dựng bảng tính Excel...</p>
        </div>
      )}

      {error && !loading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-200">
            <AlertCircle size={28} />
          </div>
          <h4 className="text-sm font-bold text-slate-800">Không thể xem trực tiếp tệp Excel</h4>
          <p className="text-xs text-slate-500 max-w-md">{error}</p>
          <button
            type="button"
            onClick={onDownload}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Download size={15} />
            <span>Tải tệp tin về máy</span>
          </button>
        </div>
      ) : (
        <>
          <div className="px-2 sm:px-4 py-2 bg-slate-100/90 border-b border-slate-200 flex flex-wrap items-center gap-2 shrink-0">
            <div role="tablist" aria-label="Trang tính" className="flex items-center gap-1.5 overflow-x-auto min-w-0 w-full md:w-auto md:flex-1 py-0.5 scrollbar-thin">
              {sheetNames.map((name, idx) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={activeSheetIdx === idx}
                  onClick={() => {
                    setActiveSheetIdx(idx);
                    setSearch('');
                    setLimit(ROW_BATCH);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 select-none ${
                    activeSheetIdx === idx
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white md:hover:bg-slate-200 text-slate-700 border border-slate-300'
                  }`}
                >
                  <TableIcon size={14} className={activeSheetIdx === idx ? 'text-white' : 'text-emerald-600'} />
                  <span className="max-w-40 truncate">{name}</span>
                  <span
                    className={`text-[10px] tabular-nums px-1.5 rounded-full ${
                      activeSheetIdx === idx ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {parsed?.rowCounts[idx] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto md:ml-auto min-w-0">
              {currentSheet && (
                <span className="text-[11px] font-mono tabular-nums text-slate-500 hidden lg:inline-block shrink-0">
                  {currentSheet.rows.length} hàng × {currentSheet.maxCols} cột
                </span>
              )}
              <div className="relative flex-1 md:flex-none min-w-0">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  aria-label="Tìm trong bảng tính"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setLimit(ROW_BATCH);
                  }}
                  placeholder="Tìm trong bảng..."
                  className="h-9 md:h-7.5 w-full md:w-52 pl-8 pr-2.5 rounded-lg border border-slate-300 bg-white text-base md:text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {isCapped && (
            <div className="px-3 sm:px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-800 text-[11px] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Info size={14} className="text-amber-600 shrink-0" />
                <span>
                  Đang hiển thị <strong>{MAX_EXCEL_ROWS}</strong> trên tổng số <strong>{totalFiltered}</strong> dòng để bảo vệ hiệu năng.
                </span>
              </div>
              <button
                type="button"
                onClick={onDownload}
                className="text-emerald-700 font-semibold underline shrink-0 cursor-pointer"
              >
                Tải file để xem trọn bộ
              </button>
            </div>
          )}

          {currentSheet && (
            <ExcelSheetTable
              sheet={currentSheet}
              displayRows={displayRows}
              totalFiltered={totalFiltered}
              hasSearch={search !== ''}
              canShowMore={canShowMore}
              shownCount={shownCount}
              nextBatch={Math.min(ROW_BATCH, Math.min(MAX_EXCEL_ROWS, totalFiltered) - shownCount)}
              onShowMore={() => setLimit((l) => l + ROW_BATCH)}
            />
          )}
        </>
      )}
    </div>
  );
};
