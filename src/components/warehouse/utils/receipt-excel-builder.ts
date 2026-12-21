import * as XLSX from 'xlsx';
import { ReceiptType, WarehouseItem } from '@/types';
import { WAREHOUSE_ITEM_TYPE_MAP } from '@/config/warehouse';
import { buildCascadeParts } from './receipt-excel-cascade';
import { toDisplayUnit } from './unit-mapping';
import {
  buildStylesXml,
  fNumCell,
  fStrCell,
  numCell,
  STANDARD_UNITS,
  strCell,
  SUGGESTED_COLORS,
  type TemplateLibrary,
} from './receipt-excel-xml';

export type { TemplateLibrary, TemplateLibraryRow } from './receipt-excel-xml';


export interface ReceiptParty {
  projectName: string;
  customerName: string;
}

interface SampleRowData {
  code: string;
  name: string;
  color: string;
  unit: string;
  qty: number;
  price: number;
  note: string;
}


function buildSampleRows(receiptType: ReceiptType, existingItems: WarehouseItem[]): SampleRowData[] {
  if (receiptType === 'export' && existingItems.length > 0) {
    return [...existingItems]
      .sort((a, b) => Number(b.availableStock > 0) - Number(a.availableStock > 0))
      .slice(0, 3)
      .map((it) => ({
        code: it.itemCode,
        name: it.itemName,
        color: it.colorName || '',
        unit: toDisplayUnit(it.unit),
        qty: 1,
        price: it.costPrice || 0,
        note: 'Dòng mẫu xuất kho — có thể sửa hoặc xóa',
      }));
  }
  if (receiptType === 'import' && existingItems.length >= 3) {
    return existingItems.slice(0, 3).map((it) => ({
      code: it.itemCode,
      name: it.itemName,
      color: it.colorName || '',
      unit: toDisplayUnit(it.unit),
      qty: 10,
      price: it.costPrice || 0,
      note: 'Dòng mẫu nhập kho — có thể sửa hoặc xóa',
    }));
  }
  return [
    {
      code: 'XF55-01',
      name: 'Khung bao cửa đi mở quay hệ 55 Xingfa',
      color: 'Xám ghi',
      unit: 'Cây',
      qty: 20,
      price: 380000,
      note: 'Nhôm dày 2.0mm (Dòng mẫu)',
    },
    {
      code: 'BL-3D-KL',
      name: 'Bản lề 3D cửa đi Kinlong chính hãng',
      color: 'Đen',
      unit: 'Bộ',
      qty: 60,
      price: 85000,
      note: 'Phụ kiện đồng bộ (Dòng mẫu)',
    },
    {
      code: 'KEO-APOLLO-A500',
      name: 'Keo Silicone trung tính Apollo A500',
      color: 'Trắng sữa',
      unit: 'Chai',
      qty: 100,
      price: 52000,
      note: 'Thùng 25 chai (Dòng mẫu)',
    },
  ];
}


function buildSheet1DataRowsXml(receiptType: ReceiptType, existingItems: WarehouseItem[]): string {
  const samples = buildSampleRows(receiptType, existingItems);
  const lookupRange = `Danh_Muc_Kho!$A$2:$G$${Math.max(existingItems.length + 1, 2)}`;
  let totalSampleAmount = 0;
  const rows: string[] = [];

  for (let idx = 0; idx < 15; idx++) {
    const r = idx + 5;
    const sample = samples[idx];
    const totalF = `IF(AND(ISNUMBER(F${r}),ISNUMBER(G${r})),F${r}*G${r},0)`;
    if (sample) {
      const amount = sample.qty * sample.price;
      totalSampleAmount += amount;
      rows.push(
        `<row r="${r}" ht="22" customHeight="1">${numCell(`A${r}`, idx + 1, 4)}${strCell(`B${r}`, sample.code, 5)}${strCell(`C${r}`, sample.name, 6)}${strCell(`D${r}`, sample.color, 6)}${strCell(`E${r}`, sample.unit, 4)}${numCell(`F${r}`, sample.qty, 7)}${numCell(`G${r}`, sample.price, 7)}${fNumCell(`H${r}`, totalF, amount, 8)}${strCell(`I${r}`, sample.note, 6)}</row>`,
      );
    } else if (existingItems.length > 0) {
      const nameF = `IF(B${r}="","",IFERROR(VLOOKUP(B${r},${lookupRange},2,FALSE),""))`;
      const colorF = `IF(B${r}="","",IFERROR(VLOOKUP(B${r},${lookupRange},4,FALSE),""))`;
      const unitF = `IF(B${r}="","",IFERROR(VLOOKUP(B${r},${lookupRange},5,FALSE),"Cây"))`;
      const priceF = `IF(B${r}="",0,IFERROR(VLOOKUP(B${r},${lookupRange},7,FALSE),0))`;
      rows.push(
        `<row r="${r}" ht="22" customHeight="1">${numCell(`A${r}`, idx + 1, 4)}${strCell(`B${r}`, '', 5)}${fStrCell(`C${r}`, nameF, '', 6)}${fStrCell(`D${r}`, colorF, '', 6)}${fStrCell(`E${r}`, unitF, '', 4)}<c r="F${r}" s="7"/>${fNumCell(`G${r}`, priceF, 0, 7)}${fNumCell(`H${r}`, totalF, 0, 8)}${strCell(`I${r}`, '', 6)}</row>`,
      );
    } else {
      rows.push(
        `<row r="${r}" ht="22" customHeight="1">${numCell(`A${r}`, idx + 1, 4)}${strCell(`B${r}`, '', 5)}${strCell(`C${r}`, '', 6)}${strCell(`D${r}`, '', 6)}${strCell(`E${r}`, '', 4)}<c r="F${r}" s="7"/><c r="G${r}" s="7"/>${fNumCell(`H${r}`, totalF, 0, 8)}${strCell(`I${r}`, '', 6)}</row>`,
      );
    }
  }

  const mergeTail = ['B', 'C', 'D', 'E', 'F', 'G'].map((c) => `<c r="${c}20" s="9"/>`).join('');
  rows.push(
    `<row r="20" ht="26" customHeight="1">${strCell('A20', 'TỔNG CỘNG TIỀN HÀNG (VNĐ):', 9)}${mergeTail}${fNumCell('H20', 'SUM(H5:H19)', totalSampleAmount, 10)}<c r="I20" s="9"/></row>`,
  );
  return rows.join('');
}

function buildSheet1Xml(receiptType: ReceiptType, existingItems: WarehouseItem[], party?: ReceiptParty): string {
  const isImport = receiptType === 'import';
  const title = isImport ? 'BIỂU MẪU NHẬP LIỆU PHIẾU NHẬP KHO VẬT TƯ' : 'BIỂU MẪU NHẬP LIỆU PHIẾU XUẤT KHO VẬT TƯ';
  const guide = isImport
    ? 'Hướng dẫn: Chọn Mã vật tư từ danh sách gợi ý (tự động điền Tên, Màu, ĐVT, Đơn giá từ kho) hoặc gõ mã vật tư mới. Các cột (*) là bắt buộc. Cột Thành tiền tự động tính.'
    : 'Hướng dẫn: Chọn Mã vật tư có sẵn trong kho (tự động điền Tên, Màu, ĐVT, Giá vốn; xem tồn kho ở sheet Danh_Muc_Kho). Số lượng xuất không vượt quá Tồn khả dụng.';

  const cols = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
  const row1 = `<row r="1" ht="32" customHeight="1">${strCell('A1', title, 1)}${cols.map((c) => `<c r="${c}1" s="1"/>`).join('')}</row>`;
  const row2 = `<row r="2" ht="26" customHeight="1">${strCell('A2', guide, 2)}${cols.map((c) => `<c r="${c}2" s="2"/>`).join('')}</row>`;
  const headers = [
    ['A4', 'STT'],
    ['B4', 'Mã vật tư (*)'],
    ['C4', 'Tên vật tư & Quy cách (*)'],
    ['D4', 'Màu sắc'],
    ['E4', 'Đơn vị tính (*)'],
    ['F4', 'Số lượng (*)'],
    ['G4', 'Đơn giá (VNĐ)'],
    ['H4', 'Thành tiền (VNĐ)'],
    ['I4', 'Ghi chú'],
  ];
  // Phiếu xuất ghi khách hàng ở dòng 3 (chưa chọn dự án thì để trống cho người dùng điền khi in); phiếu nhập giữ dòng đệm
  const projectText = party?.projectName ? `          Dự án: ${party.projectName}` : '';
  const partyText = `Khách hàng: ${party?.customerName ?? ''}${projectText}`;
  const row3 = isImport
    ? '<row r="3" ht="10" customHeight="1"/>'
    : `<row r="3" ht="24" customHeight="1">${strCell('A3', partyText, 5)}${cols.map((c) => `<c r="${c}3" s="5"/>`).join('')}</row>`;
  const merges = ['A1:I1', 'A2:I2', ...(isImport ? [] : ['A3:I3']), 'A20:G20'];
  const row4 = `<row r="4" ht="28" customHeight="1">${headers.map(([ref, lbl]) => strCell(ref, lbl, 3)).join('')}</row>`;

  const validations: string[] = [
    `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="E5:E200"><formula1>Danh_Muc_Kho!$I$2:$I$${STANDARD_UNITS.length + 1}</formula1></dataValidation>`,
    `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="D5:D200"><formula1>Danh_Muc_Kho!$J$2:$J$${SUGGESTED_COLORS.length + 1}</formula1></dataValidation>`,
  ];
  if (existingItems.length > 0) {
    validations.push(
      `<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="0" sqref="B5:B200"><formula1>Danh_Muc_Kho!$A$2:$A$${existingItems.length + 1}</formula1></dataValidation>`,
    );
  }

  const colWidths = [6, 22, 36, 18, 15, 14, 18, 20, 28].map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="B5" sqref="B5"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colWidths}</cols>
  <sheetData>${row1}${row2}${row3}${row4}${buildSheet1DataRowsXml(receiptType, existingItems)}</sheetData>
  <mergeCells count="${merges.length}">${merges.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>
  <dataValidations count="${validations.length}">${validations.join('')}</dataValidations>
</worksheet>`;
}

function buildSheet2Xml(existingItems: WarehouseItem[]): string {
  const headers = [
    ['A1', 'Mã vật tư'],
    ['B1', 'Tên vật tư & Quy cách'],
    ['C1', 'Phân loại'],
    ['D1', 'Màu sắc'],
    ['E1', 'Đơn vị tính'],
    ['F1', 'Tồn khả dụng'],
    ['G1', 'Đơn giá vốn (VNĐ)'],
    ['I1', 'ĐVT Chuẩn'],
    ['J1', 'Màu Sắc Gợi Ý'],
  ];
  const rows: string[] = [`<row r="1" ht="26" customHeight="1">${headers.map(([ref, lbl]) => strCell(ref, lbl, 3)).join('')}</row>`];
  const maxRows = Math.max(existingItems.length, STANDARD_UNITS.length, SUGGESTED_COLORS.length);

  for (let idx = 0; idx < maxRows; idx++) {
    const r = idx + 2;
    const item = existingItems[idx];
    let cells = '';
    if (item) {
      cells +=
        strCell(`A${r}`, item.itemCode, 5) +
        strCell(`B${r}`, item.itemName, 6) +
        strCell(`C${r}`, WAREHOUSE_ITEM_TYPE_MAP[item.itemType] || item.itemType, 4) +
        strCell(`D${r}`, item.colorName || '', 6) +
        strCell(`E${r}`, toDisplayUnit(item.unit), 4) +
        numCell(`F${r}`, item.availableStock ?? 0, 7) +
        numCell(`G${r}`, item.costPrice ?? 0, 7);
    }
    if (STANDARD_UNITS[idx]) cells += strCell(`I${r}`, STANDARD_UNITS[idx], 4);
    if (SUGGESTED_COLORS[idx]) cells += strCell(`J${r}`, SUGGESTED_COLORS[idx], 6);
    rows.push(`<row r="${r}" ht="20" customHeight="1">${cells}</row>`);
  }

  const colWidths = [22, 36, 16, 18, 14, 15, 18, 4, 16, 20]
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colWidths}</cols>
  <sheetData>${rows.join('')}</sheetData>
</worksheet>`;
}

export function buildReceiptTemplateXlsxBuffer(
  receiptType: ReceiptType = 'import',
  existingItems: WarehouseItem[] = [],
  party?: ReceiptParty,
  library?: TemplateLibrary,
): Uint8Array {
  const sheet1Name = receiptType === 'import' ? 'Phieu_Nhap_Kho' : 'Phieu_Xuat_Kho';
  const enc = new TextEncoder();
  // Phiếu nhập có thư viện: bảng chọn từng bước trên một sheet; còn lại giữ mẫu cũ
  const cascade = receiptType === 'import' && library ? buildCascadeParts(existingItems, library) : null;
  const cfb = XLSX.CFB.utils.cfb_new();

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>${(cascade?.extraSheets ?? []).map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 3}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheet1Name}" sheetId="1" r:id="rId1"/><sheet name="Danh_Muc_Kho" sheetId="2" r:id="rId2"/>${(cascade?.extraSheets ?? []).map((sh, k) => `<sheet name="${sh.name}" sheetId="${k + 3}" r:id="rId${k + 10}"/>`).join('')}</sheets>${cascade?.definedNames ?? ''}</workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>${(cascade?.extraSheets ?? []).map((_, k) => `<Relationship Id="rId${k + 10}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 3}.xml"/>`).join('')}<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

  XLSX.CFB.utils.cfb_add(cfb, '[Content_Types].xml', enc.encode(contentTypes));
  XLSX.CFB.utils.cfb_add(cfb, '_rels/.rels', enc.encode(rootRels));
  XLSX.CFB.utils.cfb_add(cfb, 'xl/workbook.xml', enc.encode(workbookXml));
  XLSX.CFB.utils.cfb_add(cfb, 'xl/_rels/workbook.xml.rels', enc.encode(workbookRels));
  XLSX.CFB.utils.cfb_add(cfb, 'xl/styles.xml', enc.encode(buildStylesXml()));
  XLSX.CFB.utils.cfb_add(cfb, 'xl/worksheets/sheet1.xml', enc.encode(cascade?.sheet1 ?? buildSheet1Xml(receiptType, existingItems, party)));
  XLSX.CFB.utils.cfb_add(cfb, 'xl/worksheets/sheet2.xml', enc.encode(cascade?.sheet2 ?? buildSheet2Xml(existingItems)));
  (cascade?.extraSheets ?? []).forEach((sh, k) => XLSX.CFB.utils.cfb_add(cfb, `xl/worksheets/sheet${k + 3}.xml`, enc.encode(sh.xml)));

  const zipBytes = XLSX.CFB.write(cfb, { fileType: 'zip', type: 'array', compression: true });
  return zipBytes instanceof Uint8Array ? zipBytes : new Uint8Array(zipBytes);
}
