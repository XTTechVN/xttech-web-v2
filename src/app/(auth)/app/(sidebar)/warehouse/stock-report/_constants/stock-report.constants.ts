import { money, num } from '@/components/warehouse/utils/format';
import type { WarehouseStockReportFigures } from '@/types';

export interface StockReportColumn {
  key: keyof WarehouseStockReportFigures;
  header: string;
  format: (n: number) => string;
}

// 8 cột số, đúng thứ tự trên bảng; dùng chung cho dòng tổng, dòng mặt hàng, dòng phiếu và thẻ
export const STOCK_REPORT_COLUMNS: StockReportColumn[] = [
  { key: 'openingQty', header: 'Tồn đầu kỳ', format: num },
  { key: 'openingValue', header: 'Giá trị đầu kỳ', format: money },
  { key: 'inQty', header: 'SL nhập', format: num },
  { key: 'inValue', header: 'Giá trị nhập', format: money },
  { key: 'outQty', header: 'SL xuất', format: num },
  { key: 'outValue', header: 'Giá trị xuất', format: money },
  { key: 'closingQty', header: 'Tồn cuối kỳ', format: num },
  { key: 'closingValue', header: 'Giá trị cuối kỳ', format: money },
];

export const formatReceiptDate = (iso: string) => new Date(iso).toLocaleDateString('vi-VN');
