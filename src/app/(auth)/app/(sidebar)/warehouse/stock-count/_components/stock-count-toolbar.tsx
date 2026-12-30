'use client';

import { useRef } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Dropdown } from '@/components';
import { Button, FilterDrawer, SearchField, Tabs } from '@/components-remake';
import { num } from '@/components/warehouse/utils/format';
import { STOCK_COUNT_VIEWS, type StockCountView } from '../_constants/stock-count.constants';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';

// Tab xem, tìm, lọc và Excel; ghim đỉnh vùng cuộn. Từ 1024px một hàng cao 3.5rem để tiêu đề bảng ghim ngay dưới
export function StockCountToolbar({ sheet }: { sheet: StockCountSheetState }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const counts: Record<StockCountView, number> = { all: sheet.itemCount, counted: sheet.countedCount, fix: sheet.problemCount };

  return (
    <div className="sticky top-0 z-20 -mx-4 flex flex-col gap-2 bg-slate-50 px-4 py-2 md:-mx-6 md:px-6 lg:h-14 lg:flex-row lg:items-center lg:gap-4">
      <Tabs
        label="Dòng hiển thị"
        tabs={STOCK_COUNT_VIEWS.map(({ value, label }) => ({ value, label: `${label} ${num(counts[value])}` }))}
        value={sheet.view}
        onChange={sheet.changeView}
        autoScroll={false}
        className="border-b-0 px-0 [&>button]:mb-0"
      />
      <div className="flex min-w-0 items-center gap-2 lg:flex-1 lg:justify-end">
        <SearchField value={sheet.search} onChange={sheet.changeSearch} label="Tìm mặt hàng" placeholder="Tìm theo mã, tên..." />
        <div className="ml-auto flex flex-none items-center gap-2 lg:ml-0">
          <FilterDrawer groups={sheet.filterGroups} value={sheet.filters} onChange={sheet.changeFilters} />
          <Dropdown
            align="right"
            className="flex"
            menuClassName="w-48"
            trigger={
              <Button variant="outline" icon={<FileSpreadsheet size={18} />} iconOnly="mobile" aria-haspopup="menu">
                Excel
              </Button>
            }
            items={[
              { label: 'Tải file mẫu', icon: <Download size={16} />, disabled: sheet.matchedCount === 0, onClick: sheet.downloadTemplate },
              {
                label: 'Nhập Excel',
                icon: <Upload size={16} />,
                disabled: sheet.pending || !sheet.query.data,
                onClick: () => fileInput.current?.click(),
              },
            ]}
          />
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
