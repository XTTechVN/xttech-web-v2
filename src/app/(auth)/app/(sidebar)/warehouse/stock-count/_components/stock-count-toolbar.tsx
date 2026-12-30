'use client';

import { useRef } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button, Chip, FilterDrawer, SearchField } from '@/components-remake';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';

// Tìm và lọc mặt hàng, lọc dòng đã nhập, tải mẫu và nhập Excel
export function StockCountToolbar({ sheet }: { sheet: StockCountSheetState }) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Chip selected={sheet.onlyEntered} onClick={sheet.toggleOnlyEntered}>
          {`Chỉ dòng đã nhập (${sheet.enteredCount})`}
        </Chip>
      </div>
      <div className="flex items-center gap-2">
        <SearchField value={sheet.search} onChange={sheet.changeSearch} label="Tìm mặt hàng" placeholder="Tìm theo mã, tên..." />
        <div className="ml-auto flex flex-none items-center gap-2">
          <FilterDrawer groups={sheet.filterGroups} value={sheet.filters} onChange={sheet.changeFilters} />
          <Button
            variant="outline"
            icon={<Download size={18} />}
            iconOnly="mobile"
            disabled={sheet.matchedCount === 0}
            onClick={sheet.downloadTemplate}
          >
            Tải file mẫu
          </Button>
          <Button
            variant="outline"
            icon={<Upload size={18} />}
            iconOnly="mobile"
            disabled={sheet.pending || !sheet.query.data}
            onClick={() => fileInput.current?.click()}
          >
            Nhập Excel
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            aria-label="Chọn file Excel số đếm"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void sheet.importFile(file);
            }}
          />
        </div>
      </div>
    </div>
  );
}
