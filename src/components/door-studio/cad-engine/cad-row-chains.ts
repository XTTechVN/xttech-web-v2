import { SceneCellNode } from '../studio-types';
import { MullionBar, VerticalSlice } from './cad-types';

/** Một hàng trong chuỗi hàng của 1 cột (px theo hệ tọa độ SVG, mm là số đo thật) */
export interface ColumnRow {
  yTop: number;
  yBottom: number;
  mm: number;
  editableCellId?: string;
}

export interface ColumnRowChain {
  columnIndex: number;
  /** Mép trái / phải của cột (px) */
  xLeft: number;
  xRight: number;
  rows: ColumnRow[];
}

interface RowChainViewport {
  ox: number;
  oy: number;
  fw: number;
  fh: number;
  /** Chiều cao cửa (mm) */
  h: number;
}

const ALIGN_TOLERANCE_MM = 0.5;
const ROW_MATCH_TOLERANCE_MM = 3;

const findNodeById = (node: SceneCellNode | undefined, id: string | undefined): SceneCellNode | undefined => {
  if (!node || !id) return undefined;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return undefined;
};

const unwrapFirstHorizDescendantId = (rootCell: SceneCellNode | undefined, id: string | undefined): string | undefined => {
  let curr = findNodeById(rootCell, id);
  while (curr && curr.splitDirection === 'horizontal' && curr.children && curr.children.length > 0) {
    curr = curr.children[0];
  }
  return curr?.id ?? id;
};

const unwrapLastHorizDescendantId = (rootCell: SceneCellNode | undefined, id: string | undefined): string | undefined => {
  let curr = findNodeById(rootCell, id);
  while (curr && curr.splitDirection === 'horizontal' && curr.children && curr.children.length > 0) {
    curr = curr.children[curr.children.length - 1];
  }
  return curr?.id ?? id;
};

/**
 * Ô sửa số đo của 1 hàng trong cột: ứng viên là ô ngay dưới đố trên (nextChildId) và ô ngay trên
 * đố dưới (childId) của chính cột này. Ô kế đố có thể là nút chia dọc bao nhiều cột (vd: hàng chính
 * cao 1200 chứa cột con chia ngang) nên chọn ứng viên có chiều cao khớp mm của hàng; không khớp thì
 * lùi về cách cũ (xuống theo nhánh chia ngang).
 */
const pickRowEditableCellId = (
  rootCell: SceneCellNode | undefined,
  belowUpperMullionId: string | undefined,
  aboveLowerMullionId: string | undefined,
  rowMm: number
): string | undefined => {
  const candidates = [
    unwrapFirstHorizDescendantId(rootCell, belowUpperMullionId),
    unwrapLastHorizDescendantId(rootCell, aboveLowerMullionId),
    belowUpperMullionId,
    aboveLowerMullionId,
  ].filter((id): id is string => Boolean(id));
  const matched = candidates.find((id) => {
    const node = findNodeById(rootCell, id);
    return node !== undefined && Math.abs(node.h - rowMm) <= ROW_MATCH_TOLERANCE_MM;
  });
  if (matched) return matched;
  // Đố bị kẹp hình học làm số đo vẽ lệch h danh nghĩa: chọn ô gần số đo vẽ nhất
  let best = candidates[0];
  let bestGap = Infinity;
  for (const id of candidates) {
    const node = findNodeById(rootCell, id);
    if (!node) continue;
    const gap = Math.abs(node.h - rowMm);
    if (gap < bestGap) {
      best = id;
      bestGap = gap;
    }
  }
  return best;
};

/**
 * Chuỗi hàng riêng của từng cột: lấy các đố ngang có tâm x nằm trong cột, sắp theo y,
 * biên hàng dùng TÂM đố; mm đo thật theo bản vẽ, sai số làm tròn dồn vào hàng cuối (tổng = h).
 */
export const getColumnRowChains = (
  mullions: MullionBar[],
  vertSlices: VerticalSlice[],
  viewport: RowChainViewport,
  rootCell?: SceneCellNode
): ColumnRowChain[] => {
  const { ox, oy, fw, fh, h } = viewport;
  const totalW = vertSlices.reduce((sum, slice) => sum + slice.w, 0) || 1;
  const horizMullions = mullions.filter((m) => m.info.direction === 'horizontal');
  const mmPerPx = h / (fh || 1);

  return vertSlices.map((slice, columnIndex) => {
    const colLeft = ox + (slice.xStart / totalW) * fw;
    const colRight = ox + (slice.xEnd / totalW) * fw;
    const colCenter = (colLeft + colRight) / 2;
    const columnMullions = horizMullions
      .filter((m) => m.x <= colCenter && colCenter <= m.x + m.w)
      .sort((a, b) => a.y - b.y);

    const edges = [oy, ...columnMullions.map((m) => m.y + m.h / 2), oy + fh];
    const rows: ColumnRow[] = [];
    let usedMm = 0;
    for (let idx = 0; idx < edges.length - 1; idx++) {
      const isLastRow = idx === edges.length - 2;
      // mm đo từ bản vẽ (tâm đố có thể bị kẹp hình học) — chỉ dùng để chọn ô và làm số lùi
      const drawnMm = Math.round((edges[idx + 1] - edges[idx]) * mmPerPx);
      const editableCellId =
        columnMullions.length === 0
          ? undefined
          : pickRowEditableCellId(
              rootCell,
              idx > 0 ? columnMullions[idx - 1].info.nextChildId : undefined,
              idx < columnMullions.length ? columnMullions[idx].info.childId : undefined,
              drawnMm
            );
      // Số hiển thị lấy từ h danh nghĩa của ô trong cây; không có ô thì lùi về số đo bản vẽ
      const cellNode = editableCellId ? findNodeById(rootCell, editableCellId) : undefined;
      const nominalMm = cellNode !== undefined && Number.isFinite(cellNode.h) ? Math.round(cellNode.h) : undefined;
      const mm = isLastRow ? Math.max(0, h - usedMm) : Math.max(0, nominalMm ?? drawnMm);
      usedMm += mm;
      rows.push({ yTop: edges[idx], yBottom: edges[idx + 1], mm, editableCellId });
    }
    return { columnIndex, xLeft: colLeft, xRight: colRight, rows };
  });
};

/** Các cột nhiều hàng (>= 2 hàng) — cột 1 hàng không tham gia so sánh thẳng hàng */
export const getMultiRowChains = (chains: ColumnRowChain[]): ColumnRowChain[] =>
  chains.filter((chain) => chain.rows.length > 1);

/**
 * Chọn các cột cần hiện chip số đo riêng (ngoài thước tổng bên phải): cột có mọi biên hàng trùng một biên
 * của thước thì suy ra được từ thước => ẩn; cột lệch thì hiện đủ, các cột lệch giống hệt nhau chỉ giữ cột trái nhất.
 */
export const selectChipChains = (
  chains: ColumnRowChain[],
  rulerChain: ColumnRowChain | undefined,
  viewport: RowChainViewport
): ColumnRowChain[] => {
  if (!rulerChain) return [];
  const mmPerPx = viewport.h / (viewport.fh || 1);
  const rulerEdges = [
    ...rulerChain.rows.map((row) => row.yTop),
    ...rulerChain.rows.map((row) => row.yBottom),
  ];
  const innerEdges = (chain: ColumnRowChain): number[] => chain.rows.slice(1).map((row) => row.yTop);
  const derivable = (chain: ColumnRowChain): boolean =>
    innerEdges(chain).every((edge) =>
      rulerEdges.some((rulerEdge) => Math.abs(edge - rulerEdge) * mmPerPx < ALIGN_TOLERANCE_MM)
    );
  const sameRows = (a: ColumnRowChain, b: ColumnRowChain): boolean =>
    a.rows.length === b.rows.length &&
    a.rows.every((row, idx) => Math.abs(row.yTop - b.rows[idx].yTop) * mmPerPx < ALIGN_TOLERANCE_MM);

  const kept: ColumnRowChain[] = [];
  chains
    .filter((chain) => chain !== rulerChain && !derivable(chain))
    .sort((a, b) => a.xLeft - b.xLeft)
    .forEach((chain) => {
      if (!kept.some((other) => sameRows(other, chain))) kept.push(chain);
    });
  return kept;
};

/** Thẳng hàng: mọi cột nhiều hàng có cùng số hàng và cùng biên hàng (sai số < 0.5mm quy đổi) */
export const isRowChainsAligned = (chains: ColumnRowChain[], viewport: RowChainViewport): boolean => {
  const multiRowChains = getMultiRowChains(chains);
  if (multiRowChains.length <= 1) return true;
  const mmPerPx = viewport.h / (viewport.fh || 1);
  const [reference, ...others] = multiRowChains;
  return others.every(
    (chain) =>
      chain.rows.length === reference.rows.length &&
      chain.rows.every((row, idx) => Math.abs(row.yTop - reference.rows[idx].yTop) * mmPerPx < ALIGN_TOLERANCE_MM)
  );
};
