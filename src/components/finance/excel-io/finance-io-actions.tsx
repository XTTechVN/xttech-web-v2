'use client';

import { useState } from 'react';
import { FileDown, FileUp } from 'lucide-react';
import { BulkDeleteButtons, BulkDeleteConfirm } from '@/components/catalog';
import { Button } from '@/components-remake';
import { VoucherBulkPrintControls } from '@/components/finance/voucher';
import { useCan } from '@/hooks';
import type { VoucherBulkPrint } from '@/hooks/finance/use-voucher-bulk-print';
import type { BulkDeleteFinanceResponse } from '@/types';
import { BulkDeleteResultDrawer } from './bulk-delete-result-drawer';
import { ExportExcelDrawer, type FinanceIoTarget } from './export-excel-drawer';
import { TaxInvoiceImportDrawer } from './tax-invoice-import-drawer';
import { VoucherImportDrawer } from './voucher-import-drawer';
import type { useFinanceBulkDelete } from '@/hooks/finance/use-finance-bulk-delete';

type BulkState = Omit<ReturnType<typeof useFinanceBulkDelete>, 'rowSelection'>;

interface Props {
  target: FinanceIoTarget;
  bulk: BulkState;
  /** Làm mới danh sách sau khi nhập */
  onImported: () => void;
  /** Có truyền thì thêm "In chứng từ" (in hàng loạt); loại trừ lẫn nhau với xóa hàng loạt */
  print?: VoucherBulkPrint;
}

/**
 * Cụm nút "Xuất Excel / In chứng từ / Nhập Excel / Xóa hàng loạt" của một bảng chứng từ kèm các drawer đi theo.
 * Mỗi section chỉ cần một thẻ này và truyền `rowSelection` (từ `useVoucherBulkPrint` hoặc `useFinanceBulkDelete`) xuống bảng.
 */
export function FinanceIoActions({ target, bulk, onImported, print }: Props) {
  const isPrintMode = Boolean(print?.isPrintMode);
  const { can } = useCan();
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  // Đổi key mỗi lần mở để bảng nhập bắt đầu sạch (không giữ dòng của lần trước)
  const [importKey, setImportKey] = useState(0);
  const result: BulkDeleteFinanceResponse | null = bulk.result;

  const openImport = () => {
    setImportKey((k) => k + 1);
    setImportOpen(true);
  };
  const closeImport = () => setImportOpen(false);

  return (
    <>
      {can('finance:read') && !bulk.isBulkMode && !isPrintMode && (
        <Button variant="outline" iconOnly="mobile" icon={<FileDown size={16} />} onClick={() => setExportOpen(true)}>
          Xuất Excel
        </Button>
      )}
      {print && !bulk.isBulkMode && <VoucherBulkPrintControls print={print} />}
      {can('finance_voucher:create') && !bulk.isBulkMode && !isPrintMode && (
        <Button variant="outline" iconOnly="mobile" icon={<FileUp size={16} />} onClick={openImport}>
          Nhập Excel
        </Button>
      )}
      {!isPrintMode && <BulkDeleteButtons bulk={bulk} />}

      <BulkDeleteConfirm bulk={bulk} />
      <BulkDeleteResultDrawer result={result} noun={bulk.noun} onClose={bulk.clearResult} />
      <ExportExcelDrawer isOpen={exportOpen} onClose={() => setExportOpen(false)} target={target} />
      {target.kind === 'tax_invoice' ? (
        <TaxInvoiceImportDrawer key={importKey} isOpen={importOpen} onClose={closeImport} onImported={onImported} />
      ) : (
        <VoucherImportDrawer key={importKey} isOpen={importOpen} onClose={closeImport} voucherGroup={target.group} onImported={onImported} />
      )}
    </>
  );
}
