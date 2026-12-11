import type { GlassGrilleConfig } from '@/components/door-studio/studio-types';
import type { GlassOrder, GlassPaneArchFields } from '@/types';
import { SheetCellSpec, SheetRowSpec } from './glass-excel-types';
import { formatGrilleSummary, resolvePaneGrilleGeometry } from './glass-grille-summary';
import { colIndexToLetters, XLSX_STYLE } from './xlsx-openxml-packager';

/** Tấm kính có đủ số liệu để mô tả chỉ đồng (nhóm mã kính hoặc từng ô kính của đơn). */
export interface GrillePaneSource extends GlassPaneArchFields {
  widthMm: number;
  heightMm: number;
  grilleConfig: GlassGrilleConfig | null;
}

export const strCell = (col0: number, text: string, styleId: number): SheetCellSpec => ({ col0, styleId, kind: 'str', text });
export const numCell = (col0: number, num: number, styleId: number): SheetCellSpec => ({ col0, styleId, kind: 'num', num });
export const fCell = (col0: number, formula: string, num: number, styleId: number): SheetCellSpec => ({ col0, styleId, kind: 'formula', formula, num });
export const emptyCell = (col0: number, styleId: number): SheetCellSpec => ({ col0, styleId, kind: 'empty' });

/** Địa chỉ ô theo chỉ số cột (0 = A) và số hàng (từ 1). */
export const cellRef = (col0: number, row1: number): string => `${colIndexToLetters(col0)}${row1}`;
/** Vùng trên một hàng, từ cột `fromCol0` tới `toCol0`. */
export const rangeRef = (fromCol0: number, toCol0: number, row1: number): string =>
  `${cellRef(fromCol0, row1)}:${cellRef(toCol0, row1)}`;
/** Vùng trên một cột, từ hàng `fromRow1` tới `toRow1`. */
export const colRangeRef = (col0: number, fromRow1: number, toRow1: number): string =>
  `${cellRef(col0, fromRow1)}:${cellRef(col0, toRow1)}`;

export function paneHasGrille(pane: GrillePaneSource): boolean {
  return resolvePaneGrilleGeometry(pane.grilleConfig, pane.widthMm, pane.heightMm, pane) !== null;
}

/** Ô "Chỉ đồng": mô tả nhiều dòng; "—" canh giữa khi tấm không có chỉ đồng. */
export function grilleCell(col0: number, pane: GrillePaneSource): SheetCellSpec {
  const text = formatGrilleSummary(pane.grilleConfig, pane.widthMm, pane.heightMm, pane);
  return strCell(col0, text, paneHasGrille(pane) ? XLSX_STYLE.CELL_TEXT : XLSX_STYLE.CELL_CENTER);
}

export function formatOrderMeta(order: GlassOrder): { createdStr: string; expectedStr: string; prodOrderStr: string } {
  return {
    createdStr: order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : '—',
    expectedStr: order.expectedDate ? new Date(order.expectedDate).toLocaleDateString('vi-VN') : '—',
    prodOrderStr: order.productionOrderCode || (order.productionOrderId ? `#${order.productionOrderId}` : '—'),
  };
}

/** Một khối chữ ký: cột đầu và cột cuối (gộp) của khối. */
export interface SignatureSlot { fromCol0: number; toCol0: number }

const SIGNATURE_TITLES = ['NGƯỜI LẬP ĐƠN', 'PHỤ TRÁCH KỸ THUẬT / XƯỞNG', 'XÁC NHẬN NHÀ MÁY KÍNH'] as const;

export function appendSignatureBlock(
  rows: SheetRowSpec[],
  merges: string[],
  startRow: number,
  slots: readonly [SignatureSlot, SignatureSlot, SignatureSlot],
): void {
  const rTitle = startRow + 1;
  const rSub = startRow + 2;
  for (const row of [rTitle, rSub]) {
    for (const slot of slots) merges.push(rangeRef(slot.fromCol0, slot.toCol0, row));
  }
  rows.push(
    { row1: startRow, heightPt: 12, cells: [] },
    {
      row1: rTitle,
      heightPt: 22,
      cells: slots.map((slot, idx) => strCell(slot.fromCol0, SIGNATURE_TITLES[idx], XLSX_STYLE.SIGN_TITLE)),
    },
    {
      row1: rSub,
      heightPt: 18,
      cells: slots.map((slot) => strCell(slot.fromCol0, '(Ký, ghi rõ họ tên)', XLSX_STYLE.SIGN_SUB)),
    },
  );
}
