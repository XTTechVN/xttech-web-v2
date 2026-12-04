'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { exportWarehouseStockReport } from '@/actions';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config';
import type { WarehouseItemType } from '@/types';
import { showErrorToast } from '@/utils';

const TYPE_OPTIONS = Object.entries(WAREHOUSE_ITEM_TYPE_MAP).map(([value, label]) => ({ value, label }));

// Từ ngày đầu tháng đến hôm nay, theo giờ máy
const currentMonthRange = () => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return { from: `${month}-01`, to: `${month}-${String(now.getDate()).padStart(2, '0')}` };
};

// Nằm trong Drawer nên mỗi lần mở lại bắt đầu với giá trị mặc định
function ReportForm({ onClose }: { onClose: () => void }) {
  const [range, setRange] = useState(currentMonthRange);
  const [itemType, setItemType] = useState('');
  const valid = !!range.from && !!range.to && range.from <= range.to;

  const download = useMutation({
    mutationFn: () =>
      exportWarehouseStockReport({
        dateFrom: range.from,
        dateTo: range.to,
        itemType: (itemType || undefined) as WarehouseItemType | undefined,
      }),
    onSuccess: onClose,
    onError: (e) => showErrorToast(e, 'Không thể xuất báo cáo kho'),
  });

  return (
    <>
      <DrawerHeader compact title="Xuất Nhập - Xuất - Tồn" onClose={onClose} />
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-4">
          <DateTimeField label="Từ ngày *" value={range.from} max={range.to || undefined} onChange={(from) => setRange((r) => ({ ...r, from }))} />
          <DateTimeField label="Đến ngày *" value={range.to} min={range.from || undefined} onChange={(to) => setRange((r) => ({ ...r, to }))} />
          <Select side label="Phân loại" value={itemType} options={TYPE_OPTIONS} onChange={setItemType} placeholder="Tất cả" clearLabel="Tất cả" />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" disabled={download.isPending} onClick={onClose}>
            Hủy
          </Button>
          <Button
            icon={<Download size={18} />}
            className="flex-1 md:flex-none"
            disabled={!valid}
            loading={download.isPending}
            onClick={() => download.mutate()}
          >
            Xuất Excel
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

export function StockReportDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Xuất báo cáo Nhập - Xuất - Tồn">
      <ReportForm onClose={onClose} />
    </Drawer>
  );
}
