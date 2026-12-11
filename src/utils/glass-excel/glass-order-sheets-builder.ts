import { GLASS_GRIND_LABEL_MAP } from '@/config/warehouse';
import { GlassOrder } from '@/types';
import { formatPaneShapeSummary } from '../glass-order-dxf-export';
import {
  DoorGlassSection,
  ExcelImageAsset,
  GroupedGlassOrderData,
  SheetDrawingAnchor,
  SheetRowSpec,
  WorksheetSpec,
} from './glass-excel-types';
import {
  appendSignatureBlock,
  colRangeRef,
  emptyCell,
  fCell,
  formatOrderMeta,
  grilleCell,
  numCell,
  paneHasGrille,
  rangeRef,
  strCell,
} from './glass-order-sheet-cells';
import { XLSX_STYLE } from './xlsx-openxml-packager';

/** Sheet 1 `Dat_Kinh_Nha_May`: 12 cột A-L. */
const FACTORY_COL = {
  STT: 0, CODE: 1, IMAGE: 2, GLASS: 3, SHAPE: 4, GRILLE: 5,
  WIDTH: 6, HEIGHT: 7, QTY: 8, AREA: 9, GRIND: 10, POSITIONS: 11,
} as const;
const FACTORY_LAST_COL = FACTORY_COL.POSITIONS;

/** Sheet 2 `Chi_Tiet_Theo_Ma_Cua`: 11 cột A-K. */
const DOOR_COL = {
  CAD: 0, LABEL: 1, IMAGE: 2, GLASS: 3, SHAPE: 4, GRILLE: 5,
  WIDTH: 6, HEIGHT: 7, AREA: 8, GRIND: 9, NOTE: 10,
} as const;
const DOOR_LAST_COL = DOOR_COL.NOTE;

const FIRST_DATA_ROW = 6;

function buildFactorySpecSheet(
  order: GlassOrder,
  grouped: GroupedGlassOrderData,
  paneAssets: Map<string, ExcelImageAsset>,
): WorksheetSpec {
  const { createdStr, expectedStr, prodOrderStr } = formatOrderMeta(order);
  const orderHasGrille = grouped.specGroups.some(paneHasGrille);
  const headers = [
    'STT', 'Mã kính', 'Hình ảnh & Kích thước', 'Chủng loại kính', 'Hình dạng', 'Chỉ đồng',
    'Rộng (mm)', 'Cao (mm)', 'Số lượng (tấm)', 'Tổng diện tích (m²)', 'Mài cạnh', 'Vị trí cửa áp dụng',
  ];
  // Khối thông tin: A-D | E (Hình dạng) - I (Số lượng) | J (Tổng m²) - L.
  const [metaMid, metaRight] = [FACTORY_COL.SHAPE, FACTORY_COL.AREA];
  const rows: SheetRowSpec[] = [
    { row1: 1, heightPt: 34, cells: [strCell(0, `ĐƠN ĐẶT KÍNH TÔI GIA CÔNG NHÀ MÁY — MÃ ĐƠN: ${order.code}`, XLSX_STYLE.TITLE_BANNER)] },
    { row1: 2, heightPt: 24, cells: [strCell(0, `Dự án: ${order.projectName || '—'}`, XLSX_STYLE.META_BOX), strCell(metaMid, `Lệnh SX: ${prodOrderStr}`, XLSX_STYLE.META_BOX), strCell(metaRight, `Nhà máy kính: ${order.supplierName || '—'}`, XLSX_STYLE.META_BOX)] },
    { row1: 3, heightPt: 24, cells: [strCell(0, `Ngày lập: ${createdStr}   |   Hạn giao: ${expectedStr}`, XLSX_STYLE.META_HIGHLIGHT), strCell(metaMid, `Tổng số mã: ${grouped.specGroups.length} mã   |   Tổng số tấm: ${grouped.totalPanes} tấm   |   Tổng m²: ${grouped.totalAreaM2.toFixed(3)} m²`, XLSX_STYLE.META_HIGHLIGHT), strCell(metaRight, `Ghi chú: ${order.note || 'Gia công đúng bản vẽ kỹ thuật'}`, XLSX_STYLE.META_HIGHLIGHT)] },
    { row1: 4, heightPt: 8, cells: [] },
    { row1: 5, heightPt: 30, cells: headers.map((h, idx) => strCell(idx, h, XLSX_STYLE.TABLE_HEADER)) },
  ];
  const merges: string[] = [rangeRef(0, FACTORY_LAST_COL, 1)];
  for (const row of [2, 3]) {
    merges.push(rangeRef(0, metaMid - 1, row), rangeRef(metaMid, metaRight - 1, row), rangeRef(metaRight, FACTORY_LAST_COL, row));
  }
  const anchors: SheetDrawingAnchor[] = [];

  grouped.specGroups.forEach((g, idx) => {
    const r = FIRST_DATA_ROW + idx;
    const asset = paneAssets.get(g.geometryKey);
    if (asset) anchors.push({ assetId: asset.id, col0: FACTORY_COL.IMAGE, startRow0: r - 1, endRow0: r - 1 });
    rows.push({
      row1: r,
      heightPt: paneHasGrille(g) ? 150 : 106,
      cells: [
        numCell(FACTORY_COL.STT, idx + 1, XLSX_STYLE.CELL_CENTER),
        strCell(FACTORY_COL.CODE, g.specCode, XLSX_STYLE.CELL_CODE),
        emptyCell(FACTORY_COL.IMAGE, XLSX_STYLE.CELL_CENTER),
        strCell(FACTORY_COL.GLASS, g.glassType, XLSX_STYLE.CELL_TEXT),
        strCell(FACTORY_COL.SHAPE, formatPaneShapeSummary(g.frameShape, g.archConfig, g), XLSX_STYLE.CELL_CENTER),
        grilleCell(FACTORY_COL.GRILLE, g),
        numCell(FACTORY_COL.WIDTH, g.widthMm, XLSX_STYLE.CELL_INT),
        numCell(FACTORY_COL.HEIGHT, g.heightMm, XLSX_STYLE.CELL_INT),
        numCell(FACTORY_COL.QTY, g.qty, XLSX_STYLE.CELL_INT_BOLD),
        numCell(FACTORY_COL.AREA, g.totalAreaM2, XLSX_STYLE.CELL_AREA),
        strCell(FACTORY_COL.GRIND, GLASS_GRIND_LABEL_MAP[g.grindType] || g.grindType, XLSX_STYLE.CELL_CENTER),
        strCell(FACTORY_COL.POSITIONS, g.positionsSummary, XLSX_STYLE.CELL_TEXT),
      ],
    });
  });

  const lastDataRow = Math.max(FIRST_DATA_ROW, FIRST_DATA_ROW - 1 + grouped.specGroups.length);
  const totalRow = FIRST_DATA_ROW + grouped.specGroups.length;
  merges.push(rangeRef(0, FACTORY_COL.QTY - 1, totalRow), rangeRef(FACTORY_COL.GRIND, FACTORY_LAST_COL, totalRow));
  rows.push({
    row1: totalRow,
    heightPt: 28,
    cells: [
      strCell(0, 'TỔNG CỘNG ĐƠN ĐẶT KÍNH:', XLSX_STYLE.TOTAL_LABEL),
      fCell(FACTORY_COL.QTY, `SUM(${colRangeRef(FACTORY_COL.QTY, FIRST_DATA_ROW, lastDataRow)})`, grouped.totalPanes, XLSX_STYLE.TOTAL_INT),
      fCell(FACTORY_COL.AREA, `SUM(${colRangeRef(FACTORY_COL.AREA, FIRST_DATA_ROW, lastDataRow)})`, grouped.totalAreaM2, XLSX_STYLE.TOTAL_AREA),
      emptyCell(FACTORY_COL.GRIND, XLSX_STYLE.TOTAL_LABEL),
    ],
  });
  // Chữ ký: A-C | E-H | J-L (chừa cột D và I).
  appendSignatureBlock(rows, merges, totalRow + 1, [
    { fromCol0: 0, toCol0: 2 },
    { fromCol0: 4, toCol0: 7 },
    { fromCol0: 9, toCol0: FACTORY_LAST_COL },
  ]);

  const colWidths = [6, 11, orderHasGrille ? 40 : 28, 30, 20, orderHasGrille ? 36 : 14, 12, 12, 14, 17, 16, 34];
  return { name: 'Dat_Kinh_Nha_May', colWidths, freezeTopRows: 5, rows, merges, anchors };
}

function formatDoorBannerTitle(sec: DoorGlassSection): string {
  if (sec.isManualGroup) {
    return `NHÓM KÍNH LẺ / DỰ PHÒNG / THAY THẾ NGOÀI CỬA   |   Tổng: ${sec.totalPanes} tấm (${sec.totalAreaM2.toFixed(3)} m²)`;
  }
  const parts = [`MÃ CỬA: ${sec.positionCode} — ${sec.doorName}`];
  if (sec.floorName) parts.push(`Tầng: ${sec.floorName}`);
  if (sec.doorWidthMm > 0 && sec.doorHeightMm > 0) parts.push(`Phủ bì: ${Math.round(sec.doorWidthMm)} × ${Math.round(sec.doorHeightMm)} mm`);
  if (sec.colorName) parts.push(`Màu nhôm: ${sec.colorName}`);
  parts.push(`Tổng: ${sec.totalPanes} tấm (${sec.totalAreaM2.toFixed(3)} m²)`);
  return parts.join('   |   ');
}

function buildDoorDetailSheet(
  order: GlassOrder,
  grouped: GroupedGlassOrderData,
  paneAssets: Map<string, ExcelImageAsset>,
  doorAssets: Map<string, ExcelImageAsset>,
): WorksheetSpec {
  const { createdStr, expectedStr, prodOrderStr } = formatOrderMeta(order);
  const orderHasGrille = grouped.doorSections.some((sec) => sec.panes.some((p) => paneHasGrille(p.item)));
  const headers = [
    'Bản vẽ CAD Bộ cửa', 'Ký hiệu ô kính', 'Hình vẽ & Kích thước tấm kính', 'Chủng loại kính',
    'Hình dạng', 'Chỉ đồng', 'Rộng (mm)', 'Cao (mm)', 'Diện tích (m²)', 'Mài cạnh', 'Ghi chú',
  ];
  // Hàng 2: A-D | E (Hình dạng) - H (Cao) | I (Diện tích) - K. Hàng 3: A-G (tới Rộng) | H (Cao) - K.
  const [meta2Mid, meta2Right, meta3Right] = [DOOR_COL.SHAPE, DOOR_COL.AREA, DOOR_COL.HEIGHT];
  const rows: SheetRowSpec[] = [
    { row1: 1, heightPt: 34, cells: [strCell(0, `CHI TIẾT Ô KÍNH THEO BẢN VẼ TỪNG MÃ CỬA — MÃ ĐƠN: ${order.code}`, XLSX_STYLE.TITLE_BANNER)] },
    { row1: 2, heightPt: 24, cells: [strCell(0, `Dự án: ${order.projectName || '—'}`, XLSX_STYLE.META_BOX), strCell(meta2Mid, `Lệnh SX: ${prodOrderStr}`, XLSX_STYLE.META_BOX), strCell(meta2Right, `Nhà máy kính: ${order.supplierName || '—'}`, XLSX_STYLE.META_BOX)] },
    { row1: 3, heightPt: 24, cells: [strCell(0, `Ngày lập: ${createdStr}   |   Hạn giao: ${expectedStr}   |   Đối chiếu mã [K-xx] với Sheet Đặt kính`, XLSX_STYLE.META_HIGHLIGHT), strCell(meta3Right, `Tổng cộng: ${grouped.totalPanes} tấm   |   Tổng diện tích: ${grouped.totalAreaM2.toFixed(3)} m²`, XLSX_STYLE.META_HIGHLIGHT)] },
    { row1: 4, heightPt: 8, cells: [] },
    { row1: 5, heightPt: 30, cells: headers.map((h, idx) => strCell(idx, h, XLSX_STYLE.TABLE_HEADER)) },
  ];
  const merges: string[] = [
    rangeRef(0, DOOR_LAST_COL, 1),
    rangeRef(0, meta2Mid - 1, 2), rangeRef(meta2Mid, meta2Right - 1, 2), rangeRef(meta2Right, DOOR_LAST_COL, 2),
    rangeRef(0, meta3Right - 1, 3), rangeRef(meta3Right, DOOR_LAST_COL, 3),
  ];
  const anchors: SheetDrawingAnchor[] = [];
  let curRow = FIRST_DATA_ROW;

  for (const sec of grouped.doorSections) {
    merges.push(rangeRef(0, DOOR_LAST_COL, curRow));
    rows.push({ row1: curRow, heightPt: 26, cells: [strCell(0, formatDoorBannerTitle(sec), XLSX_STYLE.DOOR_BANNER)] });
    curRow += 1;

    const paneCount = Math.max(1, sec.panes.length);
    const rowHeightPt = Math.max(92, Math.ceil(180 / paneCount));
    const rStart = curRow;
    const rEnd = curRow + paneCount - 1;
    if (paneCount > 1) merges.push(colRangeRef(DOOR_COL.CAD, rStart, rEnd));

    const doorAsset = doorAssets.get(sec.sectionKey);
    if (!sec.isManualGroup && doorAsset) anchors.push({ assetId: doorAsset.id, col0: DOOR_COL.CAD, startRow0: rStart - 1, endRow0: rEnd - 1 });

    sec.panes.forEach((p, idx) => {
      const r = rStart + idx;
      const paneAsset = paneAssets.get(p.geometryKey);
      if (paneAsset) anchors.push({ assetId: paneAsset.id, col0: DOOR_COL.IMAGE, startRow0: r - 1, endRow0: r - 1 });
      rows.push({
        row1: r,
        heightPt: paneHasGrille(p.item) ? Math.max(130, rowHeightPt) : rowHeightPt,
        cells: [
          idx === 0 && sec.isManualGroup ? strCell(DOOR_COL.CAD, 'Kính lẻ ngoài cửa', XLSX_STYLE.CELL_CENTER) : emptyCell(DOOR_COL.CAD, XLSX_STYLE.CELL_CENTER),
          strCell(DOOR_COL.LABEL, `${p.paneLabel}\n[${p.specCode}]`, XLSX_STYLE.CELL_CODE),
          emptyCell(DOOR_COL.IMAGE, XLSX_STYLE.CELL_CENTER),
          strCell(DOOR_COL.GLASS, p.item.glassType, XLSX_STYLE.CELL_TEXT),
          strCell(DOOR_COL.SHAPE, formatPaneShapeSummary(p.item.frameShape, p.item.archConfig, p.item), XLSX_STYLE.CELL_CENTER),
          grilleCell(DOOR_COL.GRILLE, p.item),
          numCell(DOOR_COL.WIDTH, p.item.widthMm, XLSX_STYLE.CELL_INT),
          numCell(DOOR_COL.HEIGHT, p.item.heightMm, XLSX_STYLE.CELL_INT),
          numCell(DOOR_COL.AREA, Number(p.item.areaM2.toFixed(3)), XLSX_STYLE.CELL_AREA),
          strCell(DOOR_COL.GRIND, GLASS_GRIND_LABEL_MAP[p.item.grindType || ''] || p.item.grindType || '', XLSX_STYLE.CELL_CENTER),
          strCell(DOOR_COL.NOTE, p.noteText, XLSX_STYLE.CELL_TEXT),
        ],
      });
    });
    curRow = rEnd + 1;
  }

  const lastDataRow = Math.max(FIRST_DATA_ROW, curRow - 1);
  merges.push(rangeRef(0, DOOR_COL.AREA - 1, curRow), rangeRef(DOOR_COL.GRIND, DOOR_LAST_COL, curRow));
  rows.push({
    row1: curRow,
    heightPt: 28,
    cells: [
      strCell(0, `TỔNG CỘNG TOÀN ĐƠN (${grouped.totalPanes} TẤM):`, XLSX_STYLE.TOTAL_LABEL),
      fCell(DOOR_COL.AREA, `SUM(${colRangeRef(DOOR_COL.AREA, FIRST_DATA_ROW, lastDataRow)})`, grouped.totalAreaM2, XLSX_STYLE.TOTAL_AREA),
      emptyCell(DOOR_COL.GRIND, XLSX_STYLE.TOTAL_LABEL),
    ],
  });

  const colWidths = [34, 20, orderHasGrille ? 38 : 27, 28, 19, orderHasGrille ? 36 : 14, 12, 12, 15, 16, 24];
  return { name: 'Chi_Tiet_Theo_Ma_Cua', colWidths, freezeTopRows: 5, rows, merges, anchors };
}

export function buildGlassOrderWorksheets(
  order: GlassOrder,
  grouped: GroupedGlassOrderData,
  paneAssets: Map<string, ExcelImageAsset>,
  doorAssets: Map<string, ExcelImageAsset>,
): WorksheetSpec[] {
  return [
    buildFactorySpecSheet(order, grouped, paneAssets),
    buildDoorDetailSheet(order, grouped, paneAssets, doorAssets),
  ];
}
