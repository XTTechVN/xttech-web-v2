// File mẫu phiếu nhập kiểu "chọn từng bước ngay trên dòng": Nhóm -> Hãng / loại -> Mã vật tư, mỗi ô chỉ hiện danh sách ngắn.
// Danh sách phụ thuộc dùng tên vùng (L_i, H_g, C_j) trỏ vào sheet Danh_Muc_Kho, nơi các mục được xếp liền nhau theo nhóm.
import type { WarehouseItem } from '@/types';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config/warehouse';
import {
  esc,
  fNumCell,
  fStrCell,
  NEW_ACCESSORY_SHEET,
  NEW_FIRST_ROW,
  NEW_LAST_ROW,
  NEW_PROFILE_SHEET,
  numCell,
  STANDARD_UNITS,
  strCell,
  SUGGESTED_COLORS,
  type TemplateLibrary,
} from './receipt-excel-xml';
import { buildNewTabs, type ExtraSheet } from './receipt-excel-new-tabs';
import { toDisplayUnit } from './unit-mapping';

export const CASCADE_LOOKUP_SHEET = 'Danh_Muc_Kho';
const LOOKUP = CASCADE_LOOKUP_SHEET;
const FIRST_ROW = 5;
const ROW_COUNT = 40;
const LAST_ROW = FIRST_ROW + ROW_COUNT - 1;
const TOTAL_ROW = LAST_ROW + 1;
const TITLE = 'BIỂU MẪU NHẬP LIỆU PHIẾU NHẬP KHO VẬT TƯ';
const GUIDE =
  'Hướng dẫn: mỗi dòng chọn lần lượt Nhóm, Hãng / loại, rồi Mã vật tư (mỗi ô chỉ hiện danh sách ngắn). Tên, ĐVT, Đơn giá tự điền; thanh profile thì chọn thêm Màu sắc của hãng. Vật tư chưa có trong thư viện: khai ở tab Them_Profile hoặc Them_PhuKien rồi chọn nhóm "Thêm mới". Các cột (*) là bắt buộc, cột Thành tiền tự tính.';

const GROUP_STOCK = 'Vật tư kho';
const GROUP_PROFILE = 'Thanh profile (thư viện)';
const GROUP_ACCESSORY = 'Phụ kiện (thư viện)';
const GROUP_NEW_PROFILE = 'Thêm mới · thanh profile (tab Them_Profile)';
const GROUP_NEW_ACCESSORY = 'Thêm mới · phụ kiện (tab Them_PhuKien)';
const SUB_NEW = 'Mới thêm';

interface Entry {
  group: string;
  sub: string;
  code: string;
  name: string;
  color: string;
  unit: string;
  stock: number;
  price: number;
  weightPerM?: number;
  barLengthMm?: number;
  pricingMode?: string;
}

const byText = (a: string, b: string) => a.localeCompare(b, 'vi', { sensitivity: 'base' });

function buildEntries(items: WarehouseItem[], library: TemplateLibrary): Entry[] {
  const stock: Entry[] = items.map((it) => ({
    group: GROUP_STOCK,
    sub: WAREHOUSE_ITEM_TYPE_MAP[it.itemType] || it.itemType,
    code: it.itemCode,
    name: it.itemName,
    color: it.colorName || '',
    unit: toDisplayUnit(it.unit),
    stock: it.availableStock ?? 0,
    price: it.costPrice ?? 0,
  }));
  const fromLibrary: Entry[] = library.rows.map((r) => ({
    group: r.group === 'profile' ? GROUP_PROFILE : GROUP_ACCESSORY,
    sub: r.sub,
    code: r.code,
    name: r.name,
    color: '',
    unit: r.unit,
    stock: 0,
    price: r.costPrice,
    weightPerM: r.weightPerM,
    barLengthMm: r.barLengthMm,
    pricingMode: r.pricingMode,
  }));
  const order = [GROUP_STOCK, GROUP_PROFILE, GROUP_ACCESSORY];
  // Cùng nhóm và cùng hãng / loại phải nằm liền nhau để một tên vùng phủ đúng danh sách của nó
  return [...stock, ...fromLibrary].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || byText(a.sub, b.sub) || byText(a.code, b.code));
}

export interface CascadeParts {
  sheet1: string;
  sheet2: string;
  /** Các tab khai mới và danh sách tra cứu (chỉ khi người dùng có quyền tạo danh mục) */
  extraSheets: ExtraSheet[];
  /** Khối <definedNames> cho workbook.xml */
  definedNames: string;
}

export function buildCascadeParts(items: WarehouseItem[], library: TemplateLibrary): CascadeParts {
  const entries = buildEntries(items, library);
  // Hai nhóm "Thêm mới" đứng cuối: danh sách mã lấy từ tab Them_Profile / Them_PhuKien
  const newGroups = library.meta ? [GROUP_NEW_PROFILE, GROUP_NEW_ACCESSORY] : [];
  const groups = [...Array.from(new Set(entries.map((e) => e.group))), ...newGroups];
  // Mỗi (nhóm, hãng / loại) một mục; thứ tự khớp thứ tự dòng của `entries`
  const subs: { group: string; sub: string; from: number; to: number }[] = [];
  entries.forEach((e, i) => {
    const last = subs[subs.length - 1];
    if (last && last.group === e.group && last.sub === e.sub) last.to = i;
    else subs.push({ group: e.group, sub: e.sub, from: i, to: i });
  });
  newGroups.forEach((group) => subs.push({ group, sub: SUB_NEW, from: -1, to: -1 }));
  const colors = (() => {
    const seen = new Set<string>();
    return [...SUGGESTED_COLORS, ...library.colorNames].filter((c) => {
      const key = c.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })();
  const brandColorCells: { brand: string; colors: string[]; prices: number[]; from: number }[] = [];
  let cursor = 0;
  library.brandColors.forEach((b) => {
    brandColorCells.push({ brand: b.brand, colors: b.colors, prices: b.prices, from: cursor });
    cursor += b.colors.length;
  });
  const brandColorRows = cursor;

  // Dòng sheet (1 là tiêu đề, dữ liệu từ 2)
  const row = (index: number) => index + 2;
  const subRowOf = (subIndex: number) => row(subIndex);

  const names: string[] = [];
  subs.forEach((s, i) => {
    if (s.from < 0) {
      // Danh sách co giãn theo số dòng đã gõ ở tab khai mới (cột Mã); các dòng gõ liền nhau từ trên xuống
      const sheet = s.group === GROUP_NEW_PROFILE ? NEW_PROFILE_SHEET : NEW_ACCESSORY_SHEET;
      const codes = `${sheet}!$A$${NEW_FIRST_ROW}:$A$${NEW_LAST_ROW}`;
      names.push(`<definedName name="L_${i + 1}">OFFSET(${sheet}!$A$${NEW_FIRST_ROW},0,0,MAX(1,COUNTA(${codes})),1)</definedName>`);
    } else {
      names.push(`<definedName name="L_${i + 1}">${LOOKUP}!$A$${row(s.from)}:$A$${row(s.to)}</definedName>`);
    }
  });
  groups.forEach((g, gi) => {
    const idx = subs.flatMap((s, i) => (s.group === g ? [i] : []));
    names.push(`<definedName name="H_${gi + 1}">${LOOKUP}!$N$${subRowOf(idx[0])}:$N$${subRowOf(idx[idx.length - 1])}</definedName>`);
  });
  brandColorCells.forEach((b, j) =>
    names.push(`<definedName name="C_${j + 1}">${LOOKUP}!$P$${row(b.from)}:$P$${row(b.from + b.colors.length - 1)}</definedName>`),
  );

  // ---- Sheet 2: danh mục tra cứu
  const heads = [
    ['A1', 'Mã vật tư'],
    ['B1', 'Tên vật tư & Quy cách'],
    ['C1', 'Phân loại'],
    ['D1', 'Màu sắc'],
    ['E1', 'Đơn vị tính'],
    ['F1', 'Tồn khả dụng'],
    ['G1', 'Đơn giá (VNĐ)'],
    ['I1', 'ĐVT Chuẩn'],
    ['J1', 'Màu Sắc Gợi Ý'],
    ['K1', 'Nhóm'],
    ['M1', 'Khóa nhóm|loại'],
    ['N1', 'Hãng / loại'],
    ['O1', 'Hãng có màu'],
    ['P1', 'Màu của hãng'],
    ['R1', 'kg/m (thanh thư viện)'],
    ['S1', 'Chiều dài cây (mm)'],
    ['T1', 'Cách tính giá'],
    ['V1', 'Khóa hãng|màu'],
    ['W1', 'Giá/kg của màu'],
  ];
  const total = Math.max(entries.length, STANDARD_UNITS.length, colors.length, subs.length, brandColorRows, brandColorCells.length, groups.length);
  // Gom ô theo dòng rồi mới xếp theo thứ tự cột (Excel đòi các ô trong dòng đi từ trái sang phải)
  const cellsByRow = new Map<number, Map<string, string>>();
  const put = (r: number, col: string, xml: string) => {
    if (!cellsByRow.has(r)) cellsByRow.set(r, new Map());
    cellsByRow.get(r)!.set(col, xml);
  };
  for (let i = 0; i < total; i++) {
    const r = row(i);
    const e = entries[i];
    if (e) {
      put(r, 'A', strCell(`A${r}`, e.code, 5));
      put(r, 'B', strCell(`B${r}`, e.name, 6));
      put(r, 'C', strCell(`C${r}`, `${e.group} · ${e.sub}`, 4));
      put(r, 'D', strCell(`D${r}`, e.color, 6));
      put(r, 'E', strCell(`E${r}`, e.unit, 4));
      put(r, 'F', numCell(`F${r}`, e.stock, 7));
      put(r, 'G', numCell(`G${r}`, e.price, 7));
      if (e.weightPerM !== undefined) {
        put(r, 'R', numCell(`R${r}`, e.weightPerM, 7));
        put(r, 'S', numCell(`S${r}`, e.barLengthMm ?? 0, 7));
        put(r, 'T', strCell(`T${r}`, e.pricingMode ?? 'by_weight', 6));
      }
    }
    if (STANDARD_UNITS[i]) put(r, 'I', strCell(`I${r}`, STANDARD_UNITS[i], 4));
    if (colors[i]) put(r, 'J', strCell(`J${r}`, colors[i], 6));
    if (groups[i]) put(r, 'K', strCell(`K${r}`, groups[i], 6));
    if (subs[i]) {
      put(r, 'M', strCell(`M${r}`, `${subs[i].group}|${subs[i].sub}`, 6));
      put(r, 'N', strCell(`N${r}`, subs[i].sub, 6));
    }
    if (brandColorCells[i]) put(r, 'O', strCell(`O${r}`, brandColorCells[i].brand, 6));
  }
  // Màu của từng hãng xếp liền nhau ở cột P (mỗi hãng một đoạn); V|W là khóa "hãng|màu" và giá/kg để tính đơn giá theo màu
  brandColorCells.forEach((b) =>
    b.colors.forEach((c, k) => {
      const r = row(b.from + k);
      put(r, 'P', strCell(`P${r}`, c, 6));
      put(r, 'V', strCell(`V${r}`, `${b.brand}|${c}`, 6));
      put(r, 'W', numCell(`W${r}`, b.prices[k] ?? 0, 7));
    }),
  );
  const rows2: string[] = [`<row r="1" ht="26" customHeight="1">${heads.map(([ref, lbl]) => strCell(ref, lbl, 3)).join('')}</row>`];
  Array.from(cellsByRow.keys())
    .sort((a, b) => a - b)
    .forEach((r) => {
      const cells = Array.from(cellsByRow.get(r)!.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, xml]) => xml)
        .join('');
      rows2.push(`<row r="${r}" ht="20" customHeight="1">${cells}</row>`);
    });
  const widths2 = [22, 36, 34, 18, 14, 15, 18, 4, 16, 20, 24, 3, 40, 24, 20, 20, 3, 14, 16, 22, 3, 30, 14];
  const sheet2 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${widths2.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
  <sheetData>${rows2.join('')}</sheetData>
</worksheet>`;

  // ---- Sheet 1: bảng nhập
  const lookupRange = `${LOOKUP}!$A$2:$T$${Math.max(entries.length + 1, 2)}`;
  const colorKeyRange = `${LOOKUP}!$V$2:$V$${Math.max(brandColorRows + 1, 2)}`;
  const colorPriceRange = `${LOOKUP}!$W$2:$W$${Math.max(brandColorRows + 1, 2)}`;
  const profRange = `${NEW_PROFILE_SHEET}!$A$${NEW_FIRST_ROW}:$N$${NEW_LAST_ROW}`;
  const accRange = `${NEW_ACCESSORY_SHEET}!$A$${NEW_FIRST_ROW}:$H$${NEW_LAST_ROW}`;
  const cols = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
  const headers = ['STT', 'Nhóm', 'Hãng / loại', 'Mã vật tư (*)', 'Tên vật tư & Quy cách (*)', 'Màu sắc', 'Đơn vị tính (*)', 'Số lượng (*)', 'Đơn giá (VNĐ)', 'Thành tiền (VNĐ)', 'Ghi chú'];
  const letters = ['A', ...cols];
  const head = `<row r="4" ht="28" customHeight="1">${headers.map((h, i) => strCell(`${letters[i]}4`, h, 3)).join('')}</row>`;
  const dataRows: string[] = [];
  for (let n = 0; n < ROW_COUNT; n++) {
    const r = FIRST_ROW + n;
    // Tra danh mục (kho + thư viện) trước, rồi tới hai tab khai mới; &"" để ô trống không hiện số 0
    const look = (range: string, col: number) => `VLOOKUP(D${r},${range},${col},FALSE)`;
    const chain = (mainCol: number, profCol: number | null, accCol: number | null, fallback: string) => {
      let tail = fallback;
      if (library.meta && accCol) tail = `IFERROR(${look(accRange, accCol)}&"",${tail})`;
      if (library.meta && profCol) tail = `IFERROR(${look(profRange, profCol)}&"",${tail})`;
      return `IF(D${r}="","",IFERROR(${look(lookupRange, mainCol)},${tail}))`;
    };
    const nameF = chain(2, 2, 2, '""');
    const colorF = chain(4, null, 6, '""');
    const unitF = library.meta
      ? `IF(D${r}="","",IFERROR(${look(lookupRange, 5)},IFERROR(IF(${look(profRange, 1)}="","","Cây"),IFERROR(IF(${look(accRange, 5)}="","Cái",${look(accRange, 5)}),"Cây"))))`
      : chain(5, null, null, '"Cây"');
    const priceTail = library.meta ? `IFERROR(${look(profRange, 14)}+0,IFERROR(${look(accRange, 8)}+0,0))` : '0';
    // Thanh profile thư viện tính theo trọng lượng: đơn giá phụ thuộc màu đã chọn (kg/m x chiều dài cây x giá/kg của màu hãng đó)
    const colorPerKg = `IFERROR(INDEX(${colorPriceRange},MATCH(C${r}&"|"&F${r},${colorKeyRange},0)),0)`;
    const byWeight = `IF(AND(${look(lookupRange, 7)}=0,${look(lookupRange, 18)}>0,${look(lookupRange, 20)}="by_weight"),ROUND(${look(lookupRange, 18)}*${look(lookupRange, 19)}/1000*${colorPerKg},0),${look(lookupRange, 7)})`;
    const priceF = `IF(D${r}="",0,IFERROR(${byWeight},${priceTail}))`;
    dataRows.push(
      `<row r="${r}" ht="22" customHeight="1">${numCell(`A${r}`, n + 1, 4)}${strCell(`B${r}`, '', 4)}${strCell(`C${r}`, '', 4)}${strCell(`D${r}`, '', 5)}${fStrCell(`E${r}`, nameF, '', 6)}${fStrCell(`F${r}`, colorF, '', 6)}${fStrCell(`G${r}`, unitF, '', 4)}<c r="H${r}" s="7"/>${fNumCell(`I${r}`, priceF, 0, 7)}${fNumCell(`J${r}`, `IF(AND(ISNUMBER(H${r}),ISNUMBER(I${r})),H${r}*I${r},0)`, 0, 8)}${strCell(`K${r}`, '', 6)}</row>`,
    );
  }
  const totalRow = `<row r="${TOTAL_ROW}" ht="26" customHeight="1">${strCell(`A${TOTAL_ROW}`, 'TỔNG CỘNG TIỀN HÀNG (VNĐ):', 9)}${['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((c) => `<c r="${c}${TOTAL_ROW}" s="9"/>`).join('')}${fNumCell(`J${TOTAL_ROW}`, `SUM(J${FIRST_ROW}:J${LAST_ROW})`, 0, 10)}<c r="K${TOTAL_ROW}" s="9"/></row>`;
  const sqref = (col: string) => `${col}${FIRST_ROW}:${col}${LAST_ROW}`;
  const dv = (col: string, formula: string) =>
    `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="${sqref(col)}"><formula1>${esc(formula)}</formula1></dataValidation>`;
  const groupRange = `${LOOKUP}!$K$2:$K$${groups.length + 1}`;
  const keyRange = `${LOOKUP}!$M$2:$M$${subs.length + 1}`;
  const brandRange = `${LOOKUP}!$O$2:$O$${Math.max(brandColorCells.length + 1, 2)}`;
  const colorFallback = `${LOOKUP}!$J$2:$J$${colors.length + 1}`;
  const validations = [
    dv('B', groupRange),
    dv('C', `INDIRECT("H_"&MATCH(B${FIRST_ROW},${groupRange},0))`),
    dv('D', `INDIRECT("L_"&MATCH(B${FIRST_ROW}&"|"&C${FIRST_ROW},${keyRange},0))`),
    // Dùng IF + ISNUMBER thay vì IFERROR bọc quanh INDIRECT: với IFERROR, ô thả xuống màu bị trống trên Excel
    dv(
      'F',
      brandColorCells.length > 0
        ? `IF(ISNUMBER(MATCH(C${FIRST_ROW},${brandRange},0)),INDIRECT("C_"&MATCH(C${FIRST_ROW},${brandRange},0)),${colorFallback})`
        : colorFallback,
    ),
    dv('G', `${LOOKUP}!$I$2:$I$${STANDARD_UNITS.length + 1}`),
  ];
  const widths1 = [6, 20, 20, 22, 36, 18, 14, 14, 18, 20, 28];
  const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="B5" sqref="B5"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${widths1.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
  <sheetData><row r="1" ht="32" customHeight="1">${strCell('A1', TITLE, 1)}${cols.map((c) => `<c r="${c}1" s="1"/>`).join('')}</row><row r="2" ht="40" customHeight="1">${strCell('A2', GUIDE, 2)}${cols.map((c) => `<c r="${c}2" s="2"/>`).join('')}</row><row r="3" ht="10" customHeight="1"/>${head}${dataRows.join('')}${totalRow}</sheetData>
  <mergeCells count="3"><mergeCell ref="A1:K1"/><mergeCell ref="A2:K2"/><mergeCell ref="A${TOTAL_ROW}:I${TOTAL_ROW}"/></mergeCells>
  <dataValidations count="${validations.length}">${validations.join('')}</dataValidations>
</worksheet>`;

  // ---- Tab khai thanh profile / phụ kiện mới và danh sách tra cứu cho các ô thả xuống của chúng
  const extra = library.meta ? buildNewTabs(library.meta, colors) : null;

  return { sheet1, sheet2, extraSheets: extra?.sheets ?? [], definedNames: `<definedNames>${[...names, ...(extra?.definedNames ?? [])].join('')}</definedNames>` };
}
