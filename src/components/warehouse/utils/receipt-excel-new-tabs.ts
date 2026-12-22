// Hai tab khai thanh profile / phụ kiện chưa có trong thư viện (cột và ô thả xuống bám theo form tạo trên web) và tab danh sách tra cứu cho các ô đó.
import {
  esc,
  LIST_SHEET,
  NEW_ACCESSORY_HEADERS,
  NEW_ACCESSORY_SHEET,
  NEW_FIRST_ROW,
  NEW_LAST_ROW,
  NEW_PROFILE_HEADERS,
  NEW_PROFILE_SHEET,
  STANDARD_UNITS,
  strCell,
  type TemplateMeta,
} from './receipt-excel-xml';

export interface ExtraSheet {
  name: string;
  xml: string;
}

const SHEET_HEAD = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`;

const letter = (i: number) => String.fromCharCode(65 + i);
const cols = (widths: number[]) => `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`;
const rangeOf = (col: string, count: number) => `${LIST_SHEET}!$${col}$2:$${col}$${Math.max(count + 1, 2)}`;

interface TabSpec {
  title: string;
  guide: string;
  headers: string[];
  /** Kiểu ô cho từng cột: 5 = mã đậm, 6 = chữ, 4 = giữa, 7 = số */
  styles: number[];
  widths: number[];
  validations: { col: number; formula: string }[];
}

function tabXml({ title, guide, headers, styles, widths, validations }: TabSpec): string {
  const last = letter(headers.length - 1);
  const rest = headers.slice(1).map((_, i) => letter(i + 1));
  const head = headers.map((h, i) => strCell(`${letter(i)}4`, h, 3)).join('');
  const body: string[] = [];
  for (let r = NEW_FIRST_ROW; r <= NEW_LAST_ROW; r++) {
    body.push(
      `<row r="${r}" ht="22" customHeight="1">${headers.map((_, i) => (styles[i] === 7 ? `<c r="${letter(i)}${r}" s="7"/>` : strCell(`${letter(i)}${r}`, '', styles[i]))).join('')}</row>`,
    );
  }
  const dv = validations
    .map(
      (v) =>
        `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="${letter(v.col)}${NEW_FIRST_ROW}:${letter(v.col)}${NEW_LAST_ROW}"><formula1>${esc(v.formula)}</formula1></dataValidation>`,
    )
    .join('');
  return `${SHEET_HEAD}
  <sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="4" topLeftCell="C5" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="A5" sqref="A5"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  ${cols(widths)}
  <sheetData><row r="1" ht="32" customHeight="1">${strCell('A1', title, 1)}${rest.map((c) => `<c r="${c}1" s="1"/>`).join('')}</row><row r="2" ht="52" customHeight="1">${strCell('A2', guide, 2)}${rest.map((c) => `<c r="${c}2" s="2"/>`).join('')}</row><row r="3" ht="10" customHeight="1"/><row r="4" ht="40" customHeight="1">${head}</row>${body.join('')}</sheetData>
  <mergeCells count="2"><mergeCell ref="A1:${last}1"/><mergeCell ref="A2:${last}2"/></mergeCells>
  <dataValidations count="${validations.length}">${dv}</dataValidations>
</worksheet>`;
}

export function buildNewTabs(meta: TemplateMeta, colors: string[]): { sheets: ExtraSheet[]; definedNames: string[] } {
  // ---- Danh_Sach: nguồn cho các ô thả xuống; hệ nhôm xếp liền nhau theo từng hãng để một tên vùng phủ đúng hệ của hãng đó
  const seriesByBrand = meta.brands.map((b) => meta.series.filter((s) => s.brandCode === b.code));
  const seriesNames = seriesByBrand.flat().map((s) => s.name);
  const definedNames: string[] = [];
  let cursor = 0;
  seriesByBrand.forEach((list, j) => {
    if (list.length > 0) definedNames.push(`<definedName name="S_${j + 1}">${LIST_SHEET}!$B$${cursor + 2}:$B$${cursor + 1 + list.length}</definedName>`);
    cursor += list.length;
  });
  const columns: string[][] = [
    meta.brands.map((b) => b.name),
    seriesNames,
    meta.barTypes.map((t) => t.label),
    meta.pricingModes.map((m) => m.label),
    meta.accessoryBrands.map((b) => b.name),
    meta.categories.map((c) => c.name),
    STANDARD_UNITS,
    colors,
  ];
  const listHeads = ['Hãng nhôm', 'Hệ nhôm (theo hãng)', 'Loại thanh', 'Cách tính giá', 'Hãng phụ kiện', 'Danh mục phụ kiện', 'Đơn vị tính', 'Màu sắc gợi ý'];
  const maxRows = Math.max(...columns.map((c) => c.length), 1);
  const listRows = [`<row r="1" ht="26" customHeight="1">${listHeads.map((h, i) => strCell(`${letter(i)}1`, h, 3)).join('')}</row>`];
  for (let i = 0; i < maxRows; i++) {
    const cells = columns.map((c, k) => (c[i] ? strCell(`${letter(k)}${i + 2}`, c[i], 6) : '')).join('');
    listRows.push(`<row r="${i + 2}" ht="20" customHeight="1">${cells}</row>`);
  }
  const listXml = `${SHEET_HEAD}
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  ${cols([24, 28, 28, 34, 24, 26, 14, 20])}
  <sheetData>${listRows.join('')}</sheetData>
</worksheet>`;

  const brandRange = rangeOf('A', meta.brands.length);
  const profileXml = tabXml({
    title: 'KHAI THANH PROFILE MỚI (SẼ ĐƯỢC THÊM VÀO THƯ VIỆN DANH MỤC KHI NHẬP FILE)',
    guide:
      'Hướng dẫn: gõ liền nhau từ dòng đầu. Chọn Hãng nhôm rồi Hệ nhôm (chỉ hiện hệ của hãng đó). Cột có (*) là bắt buộc. Dòng có Mã sẽ chọn được ở sheet phiếu: Nhóm "Thêm mới · thanh profile". Chỉ các mã được dùng ở sheet phiếu mới được thêm vào thư viện, và app sẽ hỏi xác nhận trước khi thêm.',
    headers: NEW_PROFILE_HEADERS,
    styles: [5, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 6, 7],
    widths: [18, 34, 20, 22, 26, 16, 16, 18, 12, 12, 12, 12, 28, 18],
    validations: [
      { col: 2 + 0, formula: brandRange },
      { col: 3, formula: `INDIRECT("S_"&MATCH(C${NEW_FIRST_ROW},${brandRange},0))` },
      { col: 4, formula: rangeOf('C', meta.barTypes.length) },
      { col: 12, formula: rangeOf('D', meta.pricingModes.length) },
    ],
  });
  const accessoryXml = tabXml({
    title: 'KHAI PHỤ KIỆN MỚI (SẼ ĐƯỢC THÊM VÀO THƯ VIỆN DANH MỤC KHI NHẬP FILE)',
    guide:
      'Hướng dẫn: gõ liền nhau từ dòng đầu. Cột có (*) là bắt buộc. Dòng có Mã sẽ chọn được ở sheet phiếu: Nhóm "Thêm mới · phụ kiện". Chỉ các mã được dùng ở sheet phiếu mới được thêm vào thư viện, và app sẽ hỏi xác nhận trước khi thêm.',
    headers: NEW_ACCESSORY_HEADERS,
    styles: [5, 6, 6, 6, 4, 6, 6, 7],
    widths: [20, 36, 22, 24, 14, 18, 30, 18],
    validations: [
      { col: 2, formula: rangeOf('E', meta.accessoryBrands.length) },
      { col: 3, formula: rangeOf('F', meta.categories.length) },
      { col: 4, formula: rangeOf('G', STANDARD_UNITS.length) },
      { col: 5, formula: rangeOf('H', colors.length) },
    ],
  });
  return {
    sheets: [
      { name: NEW_PROFILE_SHEET, xml: profileXml },
      { name: NEW_ACCESSORY_SHEET, xml: accessoryXml },
      { name: LIST_SHEET, xml: listXml },
    ],
    definedNames,
  };
}
