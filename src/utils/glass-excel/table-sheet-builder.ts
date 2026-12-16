/** Dựng một sheet bảng biểu (đầu phiếu, tiêu đề, bảng kẻ viền, dòng tổng, ô ký) cho `packWorksheetsToXlsx`. */
import type { SheetCellSpec, SheetRowSpec, WorksheetSpec } from './glass-excel-types';
import { colIndexToLetters, XLSX_STYLE } from './xlsx-openxml-packager';

export type CellValue = string | number | null;
/** quantity: số nguyên hoặc 2 số lẻ tùy giá trị; amount: tiền, in đậm */
export type ColumnKind = 'center' | 'code' | 'text' | 'money' | 'amount' | 'quantity' | 'decimal';

export interface SheetColumn {
  header: string;
  width: number;
  kind: ColumnKind;
}

export interface SignatureSlot {
  title: string;
  /** Cột đầu và cột cuối (tính từ 0) mà ô ký chiếm */
  from: number;
  to: number;
}

export interface TableSheetInput {
  name: string;
  /** Đầu phiếu doanh nghiệp, dòng đầu in đậm */
  letterhead?: string[];
  title: string;
  /** Mỗi dòng 1 ô (trải hết bảng) hoặc 2 ô (chia đôi bảng) */
  metaRows: string[][];
  columns: SheetColumn[];
  body: CellValue[][];
  totalLabel: string;
  /** Giá trị dòng tổng theo chỉ số cột; nhãn gộp từ cột A tới trước cột đầu tiên có giá trị */
  totals: Record<number, number>;
  signatures?: SignatureSlot[];
}

const textCell = (col0: number, text: string, styleId: number): SheetCellSpec => ({ col0, styleId, kind: 'str', text });

function bodyCell(col0: number, value: CellValue, kind: ColumnKind): SheetCellSpec {
  const styles: Record<ColumnKind, number> = {
    center: XLSX_STYLE.CELL_CENTER,
    code: XLSX_STYLE.CELL_CODE,
    text: XLSX_STYLE.CELL_TEXT,
    money: XLSX_STYLE.CELL_INT,
    amount: XLSX_STYLE.CELL_INT_BOLD,
    quantity: Number.isInteger(value) ? XLSX_STYLE.CELL_INT : XLSX_STYLE.CELL_DECIMAL,
    decimal: XLSX_STYLE.CELL_DECIMAL,
  };
  return typeof value === 'number'
    ? { col0, styleId: styles[kind], kind: 'num', num: value }
    : textCell(col0, value ?? '', styles[kind]);
}

/** Excel không tự giãn dòng khi file đã đặt chiều cao: ước lượng theo số ký tự trên mỗi cột */
function fitRowHeight(values: CellValue[], columns: SheetColumn[]): number {
  const lines = values.map((value, col) =>
    typeof value === 'string' ? Math.ceil(value.length / Math.max(columns[col].width, 1)) : 1,
  );
  return Math.max(22, Math.max(1, ...lines) * 14 + 6);
}

export function buildTableSheet({
  name,
  letterhead = [],
  title,
  metaRows,
  columns,
  body,
  totalLabel,
  totals,
  signatures,
}: TableSheetInput): WorksheetSpec {
  const lastCol = columns.length - 1;
  const rows: SheetRowSpec[] = [];
  const merges: string[] = [];
  const addRow = (heightPt: number, cells: SheetCellSpec[]) => rows.push({ row1: rows.length + 1, heightPt, cells });
  const merge = (from: number, to: number) => {
    if (to > from) merges.push(`${colIndexToLetters(from)}${rows.length}:${colIndexToLetters(to)}${rows.length}`);
  };
  const addBanner = (text: string, styleId: number, heightPt: number) => {
    addRow(heightPt, [textCell(0, text, styleId)]);
    merge(0, lastCol);
  };

  // Cột bắt đầu nửa phải của dòng 2 ô: nơi bề rộng cộng dồn qua một nửa bảng
  const halfWidth = columns.reduce((sum, c) => sum + c.width, 0) / 2;
  let passed = 0;
  const splitCol = Math.max(1, columns.findIndex((c) => (passed += c.width) >= halfWidth));

  letterhead.forEach((line, idx) => addBanner(line, idx === 0 ? XLSX_STYLE.META_HIGHLIGHT : XLSX_STYLE.META_BOX, 19));
  if (letterhead.length) addRow(8, []);
  addBanner(title, XLSX_STYLE.TITLE_BANNER, 32);
  metaRows.forEach((cells) => {
    if (cells.length < 2) return addBanner(cells[0] ?? '', XLSX_STYLE.META_BOX, 20);
    addRow(20, [textCell(0, cells[0], XLSX_STYLE.META_BOX), textCell(splitCol, cells[1], XLSX_STYLE.META_BOX)]);
    merge(0, splitCol - 1);
    merge(splitCol, lastCol);
  });
  addRow(8, []);
  addRow(28, columns.map((column, col) => textCell(col, column.header, XLSX_STYLE.TABLE_HEADER)));
  const headerRows = rows.length;

  body.forEach((values) =>
    addRow(fitRowHeight(values, columns), values.map((value, col) => bodyCell(col, value, columns[col].kind))),
  );

  const firstTotalCol = Math.min(...Object.keys(totals).map(Number));
  addRow(
    26,
    columns.map((column, col) => {
      if (col === 0) return textCell(col, totalLabel, XLSX_STYLE.TOTAL_LABEL);
      const value = totals[col];
      if (value === undefined) return { col0: col, styleId: XLSX_STYLE.TOTAL_LABEL, kind: 'empty' };
      const styleId = Number.isInteger(value) ? XLSX_STYLE.TOTAL_INT : XLSX_STYLE.TOTAL_DECIMAL;
      return { col0: col, styleId, kind: 'num', num: value };
    }),
  );
  merge(0, firstTotalCol - 1);

  if (signatures?.length) {
    addRow(14, []);
    const addSignatureRow = (text: (slot: SignatureSlot) => string, styleId: number) => {
      addRow(20, signatures.map((slot) => textCell(slot.from, text(slot), styleId)));
      signatures.forEach((slot) => merge(slot.from, slot.to));
    };
    addSignatureRow((slot) => slot.title, XLSX_STYLE.SIGN_TITLE);
    addSignatureRow(() => '(Ký, họ tên)', XLSX_STYLE.SIGN_SUB);
    for (let i = 0; i < 3; i++) addRow(20, []);
  }

  return { name, rows, merges, anchors: [], freezeTopRows: headerRows, fitToWidth: true, colWidths: columns.map((c) => c.width) };
}
