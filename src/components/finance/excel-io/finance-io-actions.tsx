'use client';

import { useState } from 'react';
import { FileDown, FileUp } from 'lucide-react';
import { BulkDeleteButtons, BulkDeleteConfirm } from '@/components/catalog';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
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
}

/**
 * Cụm nút "Xuất Excel / Nhập Excel / Xóa hàng loạt" của một bảng chứng từ kèm các drawer đi theo.
 * Mỗi section chỉ cần một thẻ này và truyền `rowSelection` từ `useFinanceBulkDelete` xuống bảng.
 */
export function FinanceIoActions({ target, bulk, onImported }: Props) {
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
      {can('finance:read') && !bulk.isBulkMode && (
        <Button variant="outline" iconOnly="mobile" icon={<FileDown size={16} />} onClick={() => setExportOpen(true)}>
          Xuất Excel
        </Button>
      )}
      {can('finance_voucher:create') && !bulk.isBulkMode && (
        <Button variant="outline" iconOnly="mobile" icon={<FileUp size={16} />} onClick={openImport}>
          Nhập Excel
        </Button>
      )}
      <BulkDeleteButtons bulk={bulk} />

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
