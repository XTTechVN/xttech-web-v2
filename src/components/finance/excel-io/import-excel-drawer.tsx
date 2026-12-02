'use client';

import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Plus, Trash2, Upload } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import type { ImportFilter } from '@/hooks/finance/use-import-session';
import { showErrorToast } from '@/utils/error';
import { ImportSummaryBar } from './import-summary-bar';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** "hóa đơn" hoặc "phiếu" */
  noun: string;
  previewing: boolean;
  fileName: string | null;
  onPickFile: (file: File) => void;
  onDownloadTemplate?: () => Promise<void>;
  /** Ô chọn thêm cạnh nút chọn file (vd loại bảng kê của file GDT) */
  toolbarExtra?: ReactNode;
  onAddRow?: () => void;
  onClear: () => void;
  hasRows: boolean;
  counts: Record<ImportFilter, number>;
  filter: ImportFilter;
  onFilterChange: (filter: ImportFilter) => void;
  validating: boolean;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  committableCount: number;
  skippedCount: number;
  committing: boolean;
  onCommit: () => void;
  /** Hướng dẫn khi chưa có file */
  intro: ReactNode;
  /** Ghi chú cố định phía trên bảng */
  note?: ReactNode;
  children: ReactNode;
}

/** Khung drawer nhập Excel dùng chung: chọn file, mẫu, tóm tắt, lọc, phân trang và nút Duyệt */
export function ImportExcelDrawer(props: Props) {
  const { isOpen, onClose, title, noun, hasRows, committing } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) props.onPickFile(file);
  };

  const handleTemplate = async () => {
    if (!props.onDownloadTemplate) return;
    setDownloading(true);
    try {
      await props.onDownloadTemplate();
    } catch (err) {
      showErrorToast(err, 'Không thể tải file mẫu');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={title} width={1280}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-4">
          <input ref={inputRef} type="file" accept=".xlsx,.xlsm,.csv" onChange={handleFile} className="hidden" aria-label="Chọn file Excel" />
          <div className="flex flex-wrap items-end gap-2">
            {props.toolbarExtra}
            <Button variant="outline" loading={props.previewing} icon={<Upload size={16} />} onClick={() => inputRef.current?.click()}>
              {props.fileName ? 'Chọn file khác' : 'Chọn file Excel'}
            </Button>
            {props.onDownloadTemplate && (
              <Button variant="outline" loading={downloading} icon={<Download size={16} />} onClick={handleTemplate}>
                Tải file mẫu
              </Button>
            )}
            {props.onAddRow && (
              <Button variant="outline" icon={<Plus size={16} />} onClick={props.onAddRow}>
                {`Thêm ${noun}`}
              </Button>
            )}
            {hasRows && (
              <Button variant="ghost" icon={<Trash2 size={16} />} onClick={props.onClear}>
                Bỏ hết
              </Button>
            )}
            {props.fileName && <span className="min-w-0 truncate font-mono text-xs text-slate-600">{props.fileName}</span>}
          </div>

          {props.note}

          {!hasRows ? (
            <div className="space-y-1.5 rounded-block border border-dashed border-primary/30 bg-primary/5 p-4 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-primary">
                <FileSpreadsheet size={14} aria-hidden />
                Cách nhập từ Excel
              </div>
              {props.intro}
            </div>
          ) : (
            <>
              <ImportSummaryBar
                counts={props.counts}
                filter={props.filter}
                onFilterChange={props.onFilterChange}
                validating={props.validating}
                noun={noun}
              />
              {props.children}
              {props.pageCount > 1 && (
                <div className="flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Button variant="outline" iconOnly="mobile" icon={<ChevronLeft size={16} />} disabled={props.page === 0} onClick={() => props.onPageChange(props.page - 1)}>
                    Trang trước
                  </Button>
                  <span className="tabular-nums">{`Trang ${props.page + 1}/${props.pageCount}`}</span>
                  <Button
                    variant="outline"
                    iconOnly="mobile"
                    icon={<ChevronRight size={16} />}
                    disabled={props.page >= props.pageCount - 1}
                    onClick={() => props.onPageChange(props.page + 1)}
                  >
                    Trang sau
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-600">
            {hasRows && (
              <>
                Sẵn sàng duyệt <strong className="text-emerald-700">{props.committableCount}</strong> {noun}
                {props.skippedCount > 0 && (
                  <span className="ml-1 font-semibold text-red-600">{`(còn ${props.skippedCount} ${noun} lỗi hoặc chưa chọn cách xử lý trùng, tạm bỏ qua)`}</span>
                )}
              </>
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={committing}>
              Đóng
            </Button>
            <Button
              loading={committing}
              disabled={props.committableCount === 0 || props.validating}
              icon={<CheckCircle2 size={16} />}
              onClick={props.onCommit}
            >
              {`Duyệt nhập (${props.committableCount})`}
            </Button>
          </div>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
