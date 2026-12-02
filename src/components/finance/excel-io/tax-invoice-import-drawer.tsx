'use client';

import { useRef, useState } from 'react';
import { Select } from '@/components-remake';
import {
  commitTaxInvoiceImport,
  downloadTaxInvoiceTemplate,
  previewTaxInvoiceImport,
  validateTaxInvoiceImport,
} from '@/actions/finance';
import { TAX_INVOICE_IMPORT_DIRECTION_OPTIONS } from '@/config/finance-excel-io';
import { useCan } from '@/hooks';
import { useImportSession } from '@/hooks/finance/use-import-session';
import type { FinanceImportCommitResponse, TaxInvoiceDirection, TaxInvoiceImportRow } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import { ImportCommitResultDrawer } from './import-commit-result-drawer';
import { ImportExcelDrawer } from './import-excel-drawer';
import { TaxInvoiceImportTable } from './tax-invoice-import-table';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Làm mới danh sách hóa đơn sau khi duyệt */
  onImported: () => void;
}

const rowKeyOf = (row: TaxInvoiceImportRow) => row.rowKey;

function blankRow(rowKey: string, direction: TaxInvoiceDirection): TaxInvoiceImportRow {
  return {
    rowKey,
    sourceRow: null,
    direction,
    invoiceTemplateCode: null,
    partnerAddress: null,
    vatReturnIndicator: null,
    note: null,
    gdtStatusText: null,
    invoiceSeries: '',
    invoiceNumber: '',
    partnerTaxCode: '',
    partnerName: '',
    invoiceDate: null,
    taxableAmount: 0,
    vatAmount: 0,
    totalAmount: 0,
    vatRate: '10',
    isTaxDeductible: true,
    status: 'active',
    taxPeriodMonth: null,
    taxPeriodYear: null,
    items: [],
    resolution: 'create',
    issues: [],
    duplicate: null,
  };
}

const INTRO = (
  <>
    <p>
      1. Bấm <strong>Tải file mẫu</strong>, điền hóa đơn (dòng có chữ [VÍ DỤ] ở cột Ghi chú sẽ bị bỏ qua), hoặc chọn
      thẳng file Excel kết xuất từ Tổng cục Thuế <span className="font-mono">hoadondientu.gdt.gov.vn</span>.
    </p>
    <p>2. Chọn file để xem trước. Với file Cổng Thuế, chọn đúng loại bảng kê (Đầu vào hoặc Đầu ra) trước khi chọn file.</p>
    <p>3. Sửa trực tiếp các ô lỗi, xử lý hóa đơn trùng (Xóa khỏi lô, Ghi đè hoặc Chỉ cập nhật trạng thái) rồi bấm Duyệt nhập.</p>
  </>
);

export function TaxInvoiceImportDrawer({ isOpen, onClose, onImported }: Props) {
  const { can } = useCan();
  const [direction, setDirection] = useState<TaxInvoiceDirection>('input');
  const [file, setFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [isGdt, setIsGdt] = useState(false);
  const [result, setResult] = useState<FinanceImportCommitResponse | null>(null);
  const counter = useRef(0);

  const session = useImportSession<TaxInvoiceImportRow>({
    groupKeyOf: rowKeyOf,
    validate: async (rows, signal) => (await validateTaxInvoiceImport(rows, signal)).rows,
    commit: commitTaxInvoiceImport,
  });

  const runPreview = async (next: File, dir: TaxInvoiceDirection) => {
    setFile(next);
    setPreviewing(true);
    try {
      const res = await previewTaxInvoiceImport(next, dir);
      setIsGdt(res.format === 'gdt');
      session.load(res.rows);
    } catch (err) {
      showErrorToast(err, 'Không thể đọc file Excel hóa đơn');
    } finally {
      setPreviewing(false);
    }
  };

  const handleDirection = (value: string) => {
    const next = value as TaxInvoiceDirection;
    setDirection(next);
    // Hướng chỉ có nghĩa với file Cổng Thuế: đọc lại để áp hướng mới cho cả lô
    if (file && isGdt) void runPreview(file, next);
  };

  const handleCommit = async () => {
    try {
      const res = await session.commitValid();
      onImported();
      setResult(res);
      if (res.failedCount === 0) showSuccessToast(`Đã nhập ${res.createdCount + res.overwrittenCount + (res.statusUpdatedCount ?? 0)} hóa đơn`);
    } catch (err) {
      showErrorToast(err, 'Không thể lưu hóa đơn từ file Excel');
    }
  };

  return (
    <>
      <ImportExcelDrawer
        isOpen={isOpen}
        onClose={onClose}
        title="Nhập hóa đơn GTGT từ Excel"
        noun="hóa đơn"
        previewing={previewing}
        fileName={file?.name ?? null}
        onPickFile={(f) => void runPreview(f, direction)}
        onDownloadTemplate={downloadTaxInvoiceTemplate}
        toolbarExtra={
          <div className="w-56">
            <Select
              label="Loại bảng kê (file Cổng Thuế)"
              side
              value={direction}
              options={TAX_INVOICE_IMPORT_DIRECTION_OPTIONS}
              disabled={previewing}
              onChange={handleDirection}
            />
          </div>
        }
        onAddRow={() => {
          counter.current += 1;
          session.addRow(blankRow(`new-${counter.current}`, direction), { pristine: true });
        }}
        onClear={session.clearAll}
        hasRows={session.rows.length > 0}
        counts={session.counts}
        filter={session.filter}
        onFilterChange={session.setFilter}
        validating={session.validating}
        page={session.page}
        pageCount={session.pageCount}
        onPageChange={session.setPage}
        committableCount={session.committableCount}
        skippedCount={session.skippedCount}
        committing={session.committing}
        onCommit={handleCommit}
        intro={INTRO}
      >
        <TaxInvoiceImportTable
          groups={session.pageGroups}
          failedByKey={session.failedByKey}
          canUpdate={can('finance_voucher:update')}
          onUpdate={session.updateRow}
          onResolution={session.setGroupResolution}
          onRemove={session.removeGroup}
        />
      </ImportExcelDrawer>
      <ImportCommitResultDrawer response={result} noun="hóa đơn" onClose={() => setResult(null)} />
    </>
  );
}
