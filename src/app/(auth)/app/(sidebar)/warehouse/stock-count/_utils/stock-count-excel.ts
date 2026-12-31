// File Excel cân kho: tải mẫu đã điền sẵn tồn hệ thống, đọc lại số đếm. Còn một dòng sai thì không nạp gì.
import * as XLSX from 'xlsx';
import { LINE_NOTE_MAX_LENGTH, parseCountedCell, type StockCountDraft } from '@/components/warehouse/stock-count';
import { getItemGroupName } from '@/components/warehouse/utils/catalog-info';
import { parseUnitPriceCell } from '@/components/warehouse/utils/parse-quantity';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import type { WarehouseItem } from '@/types';
import { downloadOrShareBlob } from '@/utils/file';
import { STOCK_COUNT_EXCEL_COLUMN_WIDTHS, STOCK_COUNT_EXCEL_HEADERS as HEADERS } from '../_constants/stock-count.constants';

export interface StockCountImportError {
  /** Số dòng trong file; null là lỗi của cả file */
  row: number | null;
  itemCode: string;
  reason: string;
}

export interface StockCountImportResult {
  /** Khóa là id mặt hàng; rỗng khi có lỗi */
  drafts: Record<number, StockCountDraft>;
  errors: StockCountImportError[];
}

type Cell = string | number | undefined;
type ColumnKey = keyof typeof HEADERS;

const HEADER_SCAN_ROWS = 15;
const REQUIRED_COLUMNS: ColumnKey[] = ['code', 'system', 'counted'];

const normalize = (value: Cell) => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

export function buildStockCountWorkbook(items: WarehouseItem[]): XLSX.WorkBook {
  const rows = items.map((item) => [
    item.itemCode,
    item.itemName,
    getItemGroupName(item) ?? '',
    toDisplayUnit(item.unit),
    item.currentStock,
    item.reservedQty,
    '',
    '',
    '',
  ]);
  const sheet = XLSX.utils.aoa_to_sheet([Object.values(HEADERS), ...rows]);
  sheet['!cols'] = STOCK_COUNT_EXCEL_COLUMN_WIDTHS.map((wch) => ({ wch }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Cân kho');
  return workbook;
}

export async function downloadStockCountTemplate(items: WarehouseItem[]): Promise<void> {
  const bytes: ArrayBuffer = XLSX.write(buildStockCountWorkbook(items), { type: 'array', bookType: 'xlsx' });
  await downloadOrShareBlob(bytes, 'Mau_Can_Kho.xlsx');
}

function readSystemStock(raw: Cell): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const parsed = parseCountedCell(raw);
  return 'error' in parsed ? null : parsed.quantity;
}

export function parseStockCountMatrix(matrix: Cell[][], firstRow: number, items: WarehouseItem[]): StockCountImportResult {
  const fail = (errors: StockCountImportError[]): StockCountImportResult => ({ drafts: {}, errors });
  const headerIndex = matrix.slice(0, HEADER_SCAN_ROWS).findIndex((row) => row.some((c) => normalize(c) === normalize(HEADERS.code)));
  if (headerIndex < 0) return fail([{ row: null, itemCode: '', reason: `không thấy cột "${HEADERS.code}", hãy dùng file mẫu` }]);

  const header = matrix[headerIndex].map(normalize);
  const columns = Object.fromEntries(
    (Object.keys(HEADERS) as ColumnKey[]).map((key) => [key, header.indexOf(normalize(HEADERS[key]))]),
  ) as Record<ColumnKey, number>;
  const missing = REQUIRED_COLUMNS.filter((key) => columns[key] < 0);
  if (missing.length) return fail([{ row: null, itemCode: '', reason: `file thiếu cột ${missing.map((k) => `"${HEADERS[k]}"`).join(', ')}` }]);

  const byCode = new Map<string, WarehouseItem[]>();
  items.forEach((item) => {
    const key = normalize(item.itemCode);
    byCode.set(key, [...(byCode.get(key) ?? []), item]);
  });

  const drafts: Record<number, StockCountDraft> = {};
  const errors: StockCountImportError[] = [];
  const seen = new Map<string, number>();
  const cell = (row: Cell[], key: ColumnKey): Cell => (columns[key] < 0 ? '' : row[columns[key]]);

  for (let i = headerIndex + 1; i < matrix.length; i++) {
    const row = matrix[i];
    const countedRaw = cell(row, 'counted');
    // Ô "Số thực tế" trống: chưa đếm mặt hàng này, bỏ qua
    if (!String(countedRaw ?? '').trim()) continue;

    const fileRow = firstRow + i;
    const itemCode = String(cell(row, 'code') ?? '').trim();
    const report = (reason: string) => errors.push({ row: fileRow, itemCode, reason });
    if (!itemCode) {
      report('có số thực tế nhưng thiếu mã vật tư');
      continue;
    }
    const key = normalize(itemCode);
    const duplicateOf = seen.get(key);
    if (duplicateOf != null) {
      report(`mã đã có ở dòng ${duplicateOf}`);
      continue;
    }
    seen.set(key, fileRow);

    const matches = byCode.get(key) ?? [];
    if (matches.length !== 1) {
      report(matches.length ? 'mã này trùng ở nhiều mặt hàng trong kho, hãy nhập trực tiếp trên màn hình' : 'mã không có trong kho');
      continue;
    }
    const item = matches[0];
    const expected = readSystemStock(cell(row, 'system'));
    const counted = parseCountedCell(countedRaw);
    const price = parseUnitPriceCell(cell(row, 'price'));
    const note = String(cell(row, 'note') ?? '').trim();
    if (expected == null) report(`cột "${HEADERS.system}" trống hoặc không phải số`);
    else if ('error' in counted) report(counted.error);
    else if ('error' in price) report(price.error);
    else if (note.length > LINE_NOTE_MAX_LENGTH) report(`ghi chú dài quá ${LINE_NOTE_MAX_LENGTH} ký tự`);
    else drafts[item.id] = { counted: String(counted.quantity).replace('.', ','), expected, price: price.price == null ? null : String(price.price), note };
  }

  if (errors.length) return fail(errors);
  if (!Object.keys(drafts).length) return fail([{ row: null, itemCode: '', reason: `không dòng nào có "${HEADERS.counted}"` }]);
  return { drafts, errors };
}

export async function parseStockCountFile(file: File, items: WarehouseItem[]): Promise<StockCountImportResult> {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<Cell[]>(sheet, { header: 1, defval: '' });
  // Ma trận bắt đầu từ dòng đầu của vùng có dữ liệu, không hẳn là dòng 1
  const firstRow = XLSX.utils.decode_range(sheet['!ref'] ?? 'A1').s.r + 1;
  return parseStockCountMatrix(matrix, firstRow, items);
}
