// Phần dùng chung để dựng file Excel mẫu của phiếu kho: hằng số, ô XML, kiểu dáng và dữ liệu thư viện

export const STANDARD_UNITS = ['Cây', 'Cái', 'Bộ', 'Mét', 'Chiếc', 'Đôi', 'Cuộn', 'Hộp', 'Túi', 'Chai', 'Tấm', 'Kg'];
export const SUGGESTED_COLORS = [
  'Trắng sữa',
  'Trắng sứ',
  'Xám',
  'Xám ghi',
  'Xám đá ánh kim',
  'Nâu',
  'Nâu cafe',
  'Nâu mocha',
  'Đen',
  'Champagne',
  'Vân gỗ',
  'Anodized Vàng',
  'Bạc / Inox',
  'Vàng',
];

/** Một mục thư viện (thanh profile / phụ kiện chưa có trong kho) ghi vào sheet Danh_Muc_Kho của phiếu nhập */
export interface TemplateLibraryRow {
  code: string;
  name: string;
  unit: string;
  costPrice: number;
  /** Nhóm chọn ở bước 1 của file mẫu: thanh profile hoặc phụ kiện thư viện */
  group: 'profile' | 'accessory';
  /** Bước 2: tên hãng (thanh profile) hoặc "Phụ kiện" */
  sub: string;
  /** Chỉ thanh profile: dữ liệu để tính đơn giá theo màu đã chọn (kg/m x chiều dài cây x giá/kg của màu) */
  weightPerM?: number;
  barLengthMm?: number;
  pricingMode?: string;
}

export interface TemplateLibrary {
  rows: TemplateLibraryRow[];
  /** Tên các màu của hãng trong thư viện, thêm vào danh sách màu gợi ý */
  colorNames: string[];
  /** Có (người dùng có quyền tạo danh mục) thì file mẫu thêm hai tab khai thanh profile / phụ kiện mới */
  meta?: TemplateMeta;
  /** Màu theo từng hãng, để ô Màu sắc của thanh profile chỉ hiện đúng màu của hãng đó */
  brandColors: { brand: string; colors: string[]; /** Giá/kg của từng màu, cùng thứ tự với `colors` */ prices: number[] }[];
}

export const esc = (v: string | number | null | undefined): string =>
  String(v ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const strCell = (ref: string, text: string, s: number): string => `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${esc(text)}</t></is></c>`;
export const numCell = (ref: string, val: number, s: number): string => `<c r="${ref}" s="${s}"><v>${Number.isFinite(val) ? val : 0}</v></c>`;
export const fNumCell = (ref: string, f: string, val: number, s: number): string =>
  `<c r="${ref}" s="${s}"><f>${esc(f)}</f><v>${Number.isFinite(val) ? val : 0}</v></c>`;
export const fStrCell = (ref: string, f: string, text: string, s: number): string =>
  `<c r="${ref}" s="${s}" t="str"><f>${esc(f)}</f><v>${esc(text)}</v></c>`;

export function buildStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>
  <fonts count="6">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Arial"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
    <font><i/><sz val="10"/><color rgb="FF045863"/><name val="Arial"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
    <font><b/><sz val="10"/><color rgb="FF045863"/><name val="Arial"/></font>
    <font><b/><sz val="11"/><color rgb="FF045863"/><name val="Arial"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF045863"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6F2F3"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="11">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

/** Hai tab khai thanh profile / phụ kiện chưa có trong thư viện; phần đọc file cũng tìm sheet theo tên này */
export const NEW_PROFILE_SHEET = 'Them_Profile';
export const NEW_ACCESSORY_SHEET = 'Them_PhuKien';
export const LIST_SHEET = 'Danh_Sach';
export const NEW_FIRST_ROW = 5;
export const NEW_COUNT = 30;
export const NEW_LAST_ROW = NEW_FIRST_ROW + NEW_COUNT - 1;

/** Thứ tự cột của tab Them_Profile (đọc file dựa vào đúng thứ tự này) */
export const NEW_PROFILE_HEADERS = [
  'Mã thanh (*)',
  'Tên thanh (*)',
  'Hãng nhôm (*)',
  'Hệ nhôm (*)',
  'Loại thanh',
  'Trọng lượng (kg/m) (*)',
  'Chiều dài cây (mm)',
  'Chiều cao tiết diện (mm) (*)',
  'Trừ cánh (mm)',
  'Trừ nẹp (mm)',
  'Trừ kính (mm)',
  'Trừ đố (mm)',
  'Cách tính giá',
  'Đơn giá cố định (VNĐ)',
];
/** Thứ tự cột của tab Them_PhuKien */
export const NEW_ACCESSORY_HEADERS = ['Mã phụ kiện (*)', 'Tên phụ kiện (*)', 'Hãng (*)', 'Danh mục', 'Đơn vị tính', 'Màu sắc', 'Quy cách', 'Giá nhập (VNĐ)'];

/** Dữ liệu danh mục cho các ô thả xuống của hai tab khai mới (tên hiển thị, khớp lại bằng tên hoặc mã khi đọc file) */
export interface TemplateMeta {
  brands: { code: string; name: string }[];
  series: { code: string; name: string; brandCode: string }[];
  accessoryBrands: { code: string; name: string }[];
  categories: { code: string; name: string }[];
  barTypes: { value: string; label: string }[];
  pricingModes: { value: string; label: string }[];
}

/** Một dòng khai ở tab Them_Profile (chữ thô đúng như người dùng gõ, chưa đối chiếu danh mục) */
export interface NewProfileDraft {
  row: number;
  code: string;
  name: string;
  brand: string;
  series: string;
  barType: string;
  weightPerM: string;
  barLengthMm: string;
  sectionHeightMm: string;
  deductSashMm: string;
  deductBeadMm: string;
  deductGlassMm: string;
  deductMullionMm: string;
  pricingMode: string;
  overrideUnitPrice: string;
}

/** Một dòng khai ở tab Them_PhuKien */
export interface NewAccessoryDraft {
  row: number;
  code: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  color: string;
  specification: string;
  costPrice: string;
}
