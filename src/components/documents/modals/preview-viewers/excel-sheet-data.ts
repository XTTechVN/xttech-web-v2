import type { WorkBook, WorkSheet } from 'xlsx';

type XlsxModule = typeof import('xlsx');

export interface ParsedWorkbook {
  xlsx: XlsxModule;
  workbook: WorkBook;
  /** Số hàng có dữ liệu của từng sheet (đếm nhanh, không chuyển đổi), khớp với `rows.length` sau khi chuyển đổi */
  rowCounts: number[];
}

export interface ExcelSheet {
  /** Chỉ gồm hàng có dữ liệu (đã bỏ hàng trống) */
  rows: unknown[][];
  maxCols: number;
}

export const getExcelColLabel = (index: number): string => {
  let label = '';
  let temp = index;
  while (temp >= 0) {
    label = String.fromCharCode((temp % 26) + 65) + label;
    temp = Math.floor(temp / 26) - 1;
  }
  return label;
};

// Sheet đọc ở chế độ dense là mảng các hàng; đếm hàng có ít nhất một ô có giá trị (cùng tiêu chí bỏ hàng trống của sheet_to_json)
function countDataRows(sheet: WorkSheet | undefined): number {
  if (!Array.isArray(sheet)) return 0;
  let count = 0;
  sheet.forEach((row: unknown) => {
    if (Array.isArray(row) && row.some((cell: { v?: unknown } | undefined) => cell?.v != null)) count += 1;
  });
  return count;
}

export async function parseWorkbook(buffer: ArrayBuffer): Promise<ParsedWorkbook> {
  const xlsx = await import('xlsx');
  const options = { cellFormula: false, cellHTML: false, cellStyles: false, dense: true } as const;
  // xlsx/xls là nhị phân (zip hoặc OLE); csv là văn bản UTF-8
  const [a, b] = new Uint8Array(buffer.slice(0, 2));
  const isBinary = (a === 0x50 && b === 0x4b) || (a === 0xd0 && b === 0xcf);
  const workbook = isBinary
    ? xlsx.read(buffer, { type: 'array', ...options })
    : xlsx.read(new TextDecoder().decode(buffer), { type: 'string', ...options });
  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('Tệp Excel không chứa bảng tính (sheet) hợp lệ.');
  }
  const rowCounts = workbook.SheetNames.map((name) => countDataRows(workbook.Sheets[name]));
  return { xlsx, workbook, rowCounts };
}

// Cache theo workbook: chỉ chuyển đổi sheet khi được chọn, chọn lại không phải làm lại
const sheetCache = new WeakMap<WorkBook, Map<string, ExcelSheet>>();

export function getSheet(parsed: ParsedWorkbook, index: number): ExcelSheet {
  const { xlsx, workbook } = parsed;
  const name = workbook.SheetNames[index];
  let perBook = sheetCache.get(workbook);
  if (!perBook) {
    perBook = new Map();
    sheetCache.set(workbook, perBook);
  }
  const cached = perBook.get(name);
  if (cached) return cached;
  const rows = xlsx.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: '', blankrows: false });
  let maxCols = 1;
  for (const row of rows) if (Array.isArray(row) && row.length > maxCols) maxCols = row.length;
  const sheet = { rows, maxCols };
  perBook.set(name, sheet);
  return sheet;
}
