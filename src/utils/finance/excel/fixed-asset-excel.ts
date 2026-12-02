import * as XLSX from 'xlsx';
import {
  FIXED_ASSET_GROUP_MAP,
  FIXED_ASSET_METHOD_MAP,
  FIXED_ASSET_STATUS_MAP,
  FIXED_ASSET_USAGE_GROUP_MAP,
} from '@/config/finance-fixed-asset';
import type { FixedAssetDepreciationReport, FixedAssetRegisterReport } from '@/types';
import { formatAssetDate, formatPeriod } from '../fixed-asset';
import { buildSheetFromAoa, saveWorkbook, type SheetCell } from './finance-excel';

/** Xuất Sổ tài sản cố định (theo ngày chốt) ra Excel */
export async function exportFixedAssetRegisterExcel(report: FixedAssetRegisterReport): Promise<void> {
  const rows: SheetCell[][] = [
    ['SỔ TÀI SẢN CỐ ĐỊNH'],
    [`Tại ngày: ${formatAssetDate(report.asOfDate)}`, report.costIsCurrent ? 'Nguyên giá theo số liệu hiện hành' : ''],
    [],
    [
      'STT',
      'Mã tài sản',
      'Tên tài sản',
      'Nhóm tài sản',
      'Bộ phận sử dụng',
      'Trạng thái',
      'Ngày đưa vào sử dụng',
      'Thời gian sử dụng (tháng)',
      'Phương pháp khấu hao',
      'Nguyên giá (VNĐ)',
      'Hao mòn lũy kế (VNĐ)',
      'Giá trị còn lại (VNĐ)',
    ],
  ];

  report.rows.forEach((row, index) => {
    rows.push([
      index + 1,
      row.code,
      row.name,
      FIXED_ASSET_GROUP_MAP[row.assetGroup]?.label ?? row.assetGroup,
      row.usageGroup ? FIXED_ASSET_USAGE_GROUP_MAP[row.usageGroup]?.label ?? row.usageGroup : '',
      row.status ? FIXED_ASSET_STATUS_MAP[row.status]?.label ?? row.status : '',
      row.inServiceDate ? formatAssetDate(row.inServiceDate) : '',
      row.usefulLifeMonths,
      row.depreciationMethod ? FIXED_ASSET_METHOD_MAP[row.depreciationMethod]?.label ?? row.depreciationMethod : '',
      row.originalCost,
      row.accumulatedAsOf,
      row.bookValueAsOf,
    ]);
  });

  rows.push([
    '',
    '',
    'TỔNG CỘNG',
    '',
    '',
    '',
    '',
    '',
    '',
    report.totals.originalCost,
    report.totals.accumulated,
    report.totals.bookValue,
  ]);

  const ws = buildSheetFromAoa(rows, [6, 14, 36, 24, 20, 16, 16, 14, 26, 18, 18, 18], [9, 10, 11], 4);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'So_TSCD');
  await saveWorkbook(wb, `So_TSCD_${report.asOfDate}.xlsx`);
}

/** Xuất Bảng tính khấu hao TSCĐ theo tháng ra Excel */
export async function exportDepreciationScheduleExcel(
  report: FixedAssetDepreciationReport,
): Promise<void> {
  const first = report.periods[0];
  const last = report.periods[report.periods.length - 1];
  const periodLabels = report.periods.map((p) => formatPeriod(p.year, p.month));

  const rows: SheetCell[][] = [
    ['BẢNG TÍNH KHẤU HAO TÀI SẢN CỐ ĐỊNH'],
    [first && last ? `Từ ${formatPeriod(first.year, first.month)} đến ${formatPeriod(last.year, last.month)}` : ''],
    [],
    ['STT', 'Mã tài sản', 'Tên tài sản', 'Nhóm tài sản', ...periodLabels, 'Tổng cộng'],
  ];

  report.rows.forEach((row, index) => {
    rows.push([
      index + 1,
      row.assetCode,
      row.assetName,
      FIXED_ASSET_GROUP_MAP[row.assetGroup]?.label ?? row.assetGroup,
      ...row.amounts,
      row.total,
    ]);
  });

  rows.push(['', '', 'TỔNG CỘNG', '', ...report.columnTotals, report.grandTotal]);

  const numericCols = periodLabels.map((_, i) => 4 + i).concat(4 + periodLabels.length);
  const widths = [6, 14, 36, 24, ...periodLabels.map(() => 14), 16];
  const ws = buildSheetFromAoa(rows, widths, numericCols, 4);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bang_KH_TSCD');
  const range = first && last ? `${first.year}${String(first.month).padStart(2, '0')}_${last.year}${String(last.month).padStart(2, '0')}` : 'ky';
  await saveWorkbook(wb, `Bang_Tinh_Khau_Hao_TSCD_${range}.xlsx`);
}
