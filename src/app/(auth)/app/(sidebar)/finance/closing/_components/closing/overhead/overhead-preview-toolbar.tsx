'use client';

import React, { useState } from 'react';
import { FileSpreadsheet, ListTree } from 'lucide-react';
import { Button } from '@/components-remake';
import type { OverheadAllocationPreview } from '@/types';
import { showErrorToast } from '@/utils';
import { exportOverheadAllocationExcel } from '@/utils/finance/excel';
import { OverheadSourcesDrawer } from './overhead-sources-drawer';

export interface OverheadPreviewToolbarProps {
  preview: OverheadAllocationPreview;
  onOpenVoucherDetail?: (voucherId: number) => void;
}

/** Thanh công cụ của bảng xem trước: xem chứng từ nguồn và xuất Excel bảng phân bổ */
export function OverheadPreviewToolbar({ preview, onOpenVoucherDetail }: OverheadPreviewToolbarProps) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportOverheadAllocationExcel(preview);
    } catch (err) {
      showErrorToast(err, 'Không thể xuất Excel bảng phân bổ chi phí chung');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button variant="outline" icon={<ListTree size={16} />} onClick={() => setSourcesOpen(true)}>
        Xem chứng từ nguồn
      </Button>
      <Button variant="outline" icon={<FileSpreadsheet size={16} />} loading={exporting} onClick={handleExport}>
        Xuất Excel bảng phân bổ
      </Button>
      <OverheadSourcesDrawer
        key={`${preview.year}-${preview.month}`}
        isOpen={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        year={preview.year}
        month={preview.month}
        onOpenVoucherDetail={onOpenVoucherDetail}
      />
    </div>
  );
}
