import * as XLSX from 'xlsx';
import { PARTNER_TYPE_MAP } from '@/config/finance';
import type { ArApAgingReport } from '@/types';
import { downloadOrShareBlob } from '@/utils/file';
import { AGING_BUCKETS } from './debts.constants';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function exportArApAgingExcel(report: ArApAgingReport): Promise<void> {
  const title =
    report.kind === 'receivable'
      ? 'BÁO CÁO TUỔI NỢ PHẢI THU KHÁCH HÀNG (TK 131)'
      : 'BÁO CÁO TUỔI NỢ PHẢI TRẢ NHÀ CUNG CẤP (TK 331)';

  const buckets = AGING_BUCKETS[report.kind];

  const rows: Array<Array<string | number>> = [
    [title],
    [`Đến ngày: ${report.asOfDate}`, 'Sổ Tài chính hợp nhất', `Tổng số dư: ${report.totalBalance}`],
    [],
    [
      'STT',
      'Loại đối tượng',
      'Mã đối tượng',
      'Tên đối tượng',
      'Số điện thoại',
      'Tổng phát sinh Nợ',
      'Tổng phát sinh Có',
      'Số dư công nợ',
      ...buckets.map((b) => b.excelHeader),
    ],
  ];

  report.items.forEach((item, index) => {
    rows.push([
      index + 1,
      PARTNER_TYPE_MAP[item.partnerType]?.shortLabel || item.partnerType,
      item.partnerCode || '',
      item.partnerName,
      item.partnerPhone || '',
      item.totalDebit,
      item.totalCredit,
      item.netBalance,
      ...buckets.map((b) => item[b.key]),
    ]);
  });

  rows.push([
    '',
    '',
    '',
    'TỔNG CỘNG',
    '',
    report.items.reduce((sum, i) => sum + i.totalDebit, 0),
    report.items.reduce((sum, i) => sum + i.totalCredit, 0),
    report.totalBalance,
    ...buckets.map((b) => report.items.reduce((sum, i) => sum + i[b.key], 0)),
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [6, 14, 16, 30, 15, 18, 18, 18, ...buckets.map(() => 18)].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, report.kind === 'receivable' ? 'Cong_No_131' : 'Cong_No_331');

  const rawBytes = XLSX.write(wb, {
    bookType: 'xlsx',
    type: 'array',
    compression: true,
  }) as ArrayBuffer | Uint8Array;
  const uint8 = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
  const buffer = uint8.buffer.slice(
    uint8.byteOffset,
    uint8.byteOffset + uint8.byteLength,
  ) as ArrayBuffer;

  const prefix = report.kind === 'receivable' ? 'Tuoi_No_Phai_Thu_131' : 'Tuoi_No_Phai_Tra_331';
  await downloadOrShareBlob(buffer, `${prefix}_${report.asOfDate}.xlsx`, XLSX_MIME);
}
