/**
 * Hở chân cho ô fix sát sàn: ô lá `paneType: 'void'` nằm dưới cùng một phép chia ngang, đố giữa nó và ô trên là
 * đố hở chân. Chiều cao hở chân là `h` của ô đó (đo từ sàn tới tim đố); mọi ô hở chân trong bộ cửa cao bằng nhau.
 * Quy tắc đồng bộ phải khớp với backend (`sync_foot_gap_heights`).
 */
import type { FrameShape, SceneCellNode } from '../studio-types';
import {
  FOOT_GAP_ABOVE_MIN_MM,
  FOOT_GAP_MIN_MM,
  FOOT_GAP_PANE_TYPE,
  findNode,
  findParentNode,
  hasFrameMullionBetween,
  isFootGapCell,
  pickGlassConfig,
  rescaleTree,
} from './door-tree-utils';
import { formatReferenceValue } from './mullion-reference-utils';

/** Chiều cao hở chân khi thêm mới và cửa chưa có ô nào để trống */
const FOOT_GAP_DEFAULT_MM = 200;
/** Ô phải cao từ ngần này mới tách được một ô hở chân mà cả hai phần vẫn đạt tối thiểu */
const MIN_CELL_HEIGHT_MM = FOOT_GAP_MIN_MM + FOOT_GAP_ABOVE_MIN_MM;
const HEIGHT_EPSILON_MM = 0.001;

export interface FootGapLimits {
  minMm: number;
  maxMm: number;
  /** Chiều cao hở chân chung hiện tại */
  heightMm: number;
  /** Số ô hở chân đang đồng bộ */
  count: number;
}

export interface FootGapEdit {
  root: SceneCellNode;
  selectedCellId: string;
}

/** Vị trí của một nút so với cả bộ cửa */
interface CellContext {
  parent?: SceneCellNode;
  index: number;
  isTouchingFloor: boolean;
  isInSash: boolean;
}

type CellField = keyof SceneCellNode;

const ROOT_CONTEXT: CellContext = { index: 0, isTouchingFloor: true, isInSash: false };

/** Field không lưu trên ô để trống: kính, nẹp, nan đồng, đảo vách, Hở/Kín đáy riêng */
const VOID_FORBIDDEN_FIELDS = [
  'glassId',
  'glassName',
  'glassThickness',
  'glassSplitCount',
  'glassVisualEffect',
  'glassVisualEffectOverride',
  'glassVisualColor',
  'extraGlasses',
  'customBeads',
  'beadType',
  'beadJoint',
  'beadProfileIdOverride',
  'grilleConfig',
  'openBottomOverride',
  'hasBottomFrameOverride',
  'reversalOverride',
  'hasFrameReversalOverride',
  'reversalProfileIdOverride',
  'reversalOffsetMmOverride',
] as const satisfies readonly CellField[];

/** Field gắn với vị trí của nút (đố kế bên, khung bao riêng): ở lại nút cha khi chia, giữ của cha khi gộp */
const FRAME_FIELDS: readonly CellField[] = [
  'id',
  'w',
  'h',
  'mullionProfileId',
  'mullionCutType',
  'isFrameUnit',
  'frameProfileIdOverride',
  'frameLeftProfileIdOverride',
  'frameTopProfileIdOverride',
  'frameRightProfileIdOverride',
  'frameBottomProfileIdOverride',
  'mullionProfileIdOverride',
  'frameCornerJointOverride',
];

/** Chỉ thuộc về khung bao khi nút là một khối khung (cả cửa hoặc khối ghép) */
const FRAME_UNIT_FIELDS: readonly CellField[] = [
  'seriesIdOverride',
  'openBottomOverride',
  'hasBottomFrameOverride',
  'reversalOverride',
  'hasFrameReversalOverride',
  'reversalProfileIdOverride',
  'reversalOffsetMmOverride',
  'isHydraulic',
];

const toChildContext = (parent: SceneCellNode, parentContext: CellContext, index: number): CellContext => ({
  parent,
  index,
  isTouchingFloor:
    parentContext.isTouchingFloor &&
    (parent.splitDirection === 'vertical' || index === (parent.children?.length ?? 0) - 1),
  isInSash:
    parentContext.isInSash ||
    parent.splitType === 'sash_mullion' ||
    parent.splitType === 'sash_pair' ||
    (Boolean(parent.sashType) && parent.sashType !== 'fixed'),
});

const findCell = (
  node: SceneCellNode,
  targetId: string,
  context: CellContext = ROOT_CONTEXT
): { node: SceneCellNode; context: CellContext } | null => {
  if (node.id === targetId) return { node, context };
  const children = node.children ?? [];
  for (let idx = 0; idx < children.length; idx++) {
    const found = findCell(children[idx], targetId, toChildContext(node, context, idx));
    if (found) return found;
  }
  return null;
};

/** Ô lá fix, chạm sàn toàn cửa, không nằm trong cánh, khung chữ nhật */
const isFloorFixedLeaf = (node: SceneCellNode, context: CellContext, frameShape: FrameShape): boolean =>
  frameShape === 'rect' &&
  !node.children?.length &&
  node.sashType === 'fixed' &&
  !node.sashMullions &&
  !context.isInSash &&
  context.isTouchingFloor;

/** Ô dưới cùng (từ ô thứ 2) của một phép chia ngang, có đố khung ngăn với ô ngay trên */
const isBelowFrameMullion = (node: SceneCellNode, { parent, index }: CellContext): boolean => {
  const siblings = parent?.children ?? [];
  if (!parent || parent.splitDirection !== 'horizontal' || index < 1 || index !== siblings.length - 1) return false;
  return hasFrameMullionBetween(parent, siblings[index - 1], node);
};

const pickFields = (node: SceneCellNode, fields: readonly CellField[]): Partial<SceneCellNode> =>
  Object.fromEntries(Object.entries(node).filter(([key]) => fields.includes(key as CellField)));

const omitFields = (node: SceneCellNode, fields: readonly CellField[]): SceneCellNode => {
  const kept = Object.entries(node).filter(([key]) => !fields.includes(key as CellField));
  return Object.fromEntries(kept) as unknown as SceneCellNode;
};

const replaceNode = (root: SceneCellNode, id: string, replacement: SceneCellNode): SceneCellNode => {
  if (root.id === id) return replacement;
  if (!root.children) return root;
  return { ...root, children: root.children.map((child) => replaceNode(child, id, replacement)) };
};

const getBottomLeaf = (node: SceneCellNode): SceneCellNode => {
  const children = node.children ?? [];
  if (children.length === 0) return node;
  return getBottomLeaf(node.splitDirection === 'vertical' ? children[0] : children[children.length - 1]);
};

const stripVoidFields = (node: SceneCellNode): SceneCellNode =>
  VOID_FORBIDDEN_FIELDS.some((field) => node[field] !== undefined) ? omitFields(node, VOID_FORBIDDEN_FIELDS) : node;

/** Còn bất kỳ nút nào mang 'void' (kể cả đặt sai chỗ) hay không */
const hasVoidPane = (node: SceneCellNode): boolean =>
  node.paneType === FOOT_GAP_PANE_TYPE || Boolean(node.children?.some(hasVoidPane));

/** Đổi mọi 'void' không hợp lệ về kính; ô hợp lệ thì bỏ các field kính. Giữ nguyên tham chiếu nếu không đổi */
const sanitizeFootGaps = (node: SceneCellNode, context: CellContext, frameShape: FrameShape): SceneCellNode => {
  let next = node;
  if (node.children?.length) {
    const children = node.children.map((child, idx) =>
      sanitizeFootGaps(child, toChildContext(node, context, idx), frameShape)
    );
    if (children.some((child, idx) => child !== node.children?.[idx])) next = { ...node, children };
  }
  if (next.paneType !== FOOT_GAP_PANE_TYPE) return next;
  const isValid = isFloorFixedLeaf(node, context, frameShape) && isBelowFrameMullion(node, context);
  return isValid ? stripVoidFields(next) : { ...next, paneType: 'glass' };
};

export const collectFootGapCells = (node: SceneCellNode): SceneCellNode[] =>
  isFootGapCell(node) ? [node] : (node.children ?? []).flatMap(collectFootGapCells);

/** Mỗi ô hở chân kèm ô ngay phía trên, là ô nhận phần chênh chiều cao */
const collectFootGapSlots = (node: SceneCellNode): Array<{ cell: SceneCellNode; above: SceneCellNode }> => {
  const children = node.children ?? [];
  const nested = children.flatMap(collectFootGapSlots);
  const cell = children[children.length - 1];
  const above = children[children.length - 2];
  if (node.splitDirection !== 'horizontal' || !above || !isFootGapCell(cell)) return nested;
  return [...nested, { cell, above }];
};

/** Chiều cao hở chân tính theo mm nguyên, cùng cách làm tròn với backend */
export const getFootGapLimits = (root: SceneCellNode): FootGapLimits | null => {
  const slots = collectFootGapSlots(root);
  if (slots.length === 0) return null;
  const largest = Math.min(
    ...slots.map(({ cell, above }) => Math.round(cell.h) + Math.round(above.h) - FOOT_GAP_ABOVE_MIN_MM)
  );
  return {
    minMm: FOOT_GAP_MIN_MM,
    maxMm: Math.max(FOOT_GAP_MIN_MM, largest),
    heightMm: Math.min(...slots.map(({ cell }) => Math.round(cell.h))),
    count: slots.length,
  };
};

/** Đặt cùng một chiều cao cho mọi ô hở chân (kẹp trong giới hạn); ô ngay phía trên nhận phần chênh */
export const setFootGapHeight = (root: SceneCellNode, mm: number): SceneCellNode => {
  const limits = getFootGapLimits(root);
  if (!limits || !Number.isFinite(mm)) return root;
  const height = Math.max(limits.minMm, Math.min(limits.maxMm, Math.round(mm)));

  const apply = (node: SceneCellNode): SceneCellNode => {
    if (!node.children?.length) return node;
    let children = node.children.map(apply);
    const cell = children[children.length - 1];
    const above = children[children.length - 2];
    if (
      node.splitDirection === 'horizontal' &&
      above &&
      isFootGapCell(cell) &&
      Math.abs(cell.h - height) > HEIGHT_EPSILON_MM
    ) {
      const aboveH = Math.max(1, formatReferenceValue(above.h + cell.h - height));
      const resized = rescaleTree(above, 1, aboveH / (above.h || 1));
      children = [...children.slice(0, -2), { ...resized, w: above.w, h: aboveH }, { ...cell, h: height }];
    }
    return children.some((child, idx) => child !== node.children?.[idx]) ? { ...node, children } : node;
  };
  return apply(root);
};

/**
 * Chiều cao chung sau một thay đổi: đúng 1 ô hở chân đã có đổi số thì lấy ô đó; ngược lại lấy nhỏ nhất trong
 * các ô đã có từ trước (ô mới nhận số này); trước đó chưa có ô nào thì lấy nhỏ nhất của tất cả.
 */
const resolveSharedHeight = (prev: SceneCellNode | null, cells: SceneCellNode[]): number => {
  const prevHeights = new Map((prev ? collectFootGapCells(prev) : []).map((cell) => [cell.id, cell.h]));
  const existing = cells.filter((cell) => prevHeights.has(cell.id));
  const changed = existing.filter(
    (cell) => Math.abs(cell.h - (prevHeights.get(cell.id) ?? cell.h)) > HEIGHT_EPSILON_MM
  );
  if (changed.length === 1) return changed[0].h;
  return Math.min(...(existing.length > 0 ? existing : cells).map((cell) => cell.h));
};

/**
 * Điểm cưỡng chế duy nhất phía frontend: bỏ ô hở chân đặt sai chỗ và đồng bộ chiều cao giữa các ô.
 * `prev` là cây trước thay đổi (null khi nạp cấu hình). Chạy ở mỗi khung hình khi kéo đố nên cửa không có
 * ô để trống được trả về ngay, không sao chép cây.
 */
export const normalizeFootGaps = (
  prev: SceneCellNode | null,
  next: SceneCellNode,
  frameShape: FrameShape
): SceneCellNode => {
  if (!hasVoidPane(next)) return next;
  const valid = sanitizeFootGaps(next, ROOT_CONTEXT, frameShape);
  const cells = collectFootGapCells(valid);
  return cells.length > 0 ? setFootGapHeight(valid, resolveSharedHeight(prev, cells)) : valid;
};

export const canAddFootGap = (root: SceneCellNode, cellId: string, frameShape: FrameShape): boolean => {
  const found = findCell(root, cellId);
  if (!found || isFootGapCell(found.node) || found.node.h < MIN_CELL_HEIGHT_MM) return false;
  return isFloorFixedLeaf(found.node, found.context, frameShape);
};

/** Ô đã chia sẵn ở đáy (dưới một đố ngang) có thể để trống luôn, không cần thêm đố */
export const canConvertToFootGap = (root: SceneCellNode, cellId: string, frameShape: FrameShape): boolean => {
  const found = findCell(root, cellId);
  return Boolean(found && canAddFootGap(root, cellId, frameShape) && isBelowFrameMullion(found.node, found.context));
};

/** Chia ô thành [nội dung cũ, ô hở chân] bằng một đố ngang; trả về ô hở chân để chọn */
export const addFootGap = (root: SceneCellNode, cellId: string, frameShape: FrameShape): FootGapEdit | null => {
  const found = findCell(root, cellId);
  if (!found || !canAddFootGap(root, cellId, frameShape)) return null;
  const { node, context } = found;
  const isFrameUnit = !context.parent || Boolean(node.isFrameUnit) || context.parent.splitType === 'coupling';
  const keptFields = isFrameUnit ? [...FRAME_FIELDS, ...FRAME_UNIT_FIELDS] : FRAME_FIELDS;
  const sharedHeight = getFootGapLimits(root)?.heightMm ?? FOOT_GAP_DEFAULT_MM;
  const gapHeight = Math.min(sharedHeight, formatReferenceValue(node.h - FOOT_GAP_ABOVE_MIN_MM));
  const createId = (suffix: string) => `${node.id}_${suffix}_${crypto.randomUUID().slice(0, 8)}`;

  const contentCell: SceneCellNode = {
    ...omitFields(node, [...keptFields, 'children', 'splitDirection', 'splitType']),
    id: createId('fix'),
    w: node.w,
    h: formatReferenceValue(node.h - gapHeight),
  };
  const gapCell: SceneCellNode = {
    id: createId('gap'),
    w: node.w,
    h: gapHeight,
    sashType: 'fixed',
    paneType: FOOT_GAP_PANE_TYPE,
  };
  const container: SceneCellNode = {
    ...(pickFields(node, keptFields) as SceneCellNode),
    sashType: 'fixed',
    paneType: 'glass',
    splitDirection: 'horizontal',
    splitType: 'mullion',
    children: [contentCell, gapCell],
  };
  return { root: replaceNode(root, cellId, container), selectedCellId: gapCell.id };
};

/** Để trống chính ô đang chọn (chiều cao chung do `normalizeFootGaps` áp) */
export const convertToFootGap = (
  root: SceneCellNode,
  cellId: string,
  frameShape: FrameShape
): FootGapEdit | null => {
  const cell = findNode(root, cellId);
  if (!cell || !canConvertToFootGap(root, cellId, frameShape)) return null;
  const gapCell = stripVoidFields({ ...cell, paneType: FOOT_GAP_PANE_TYPE });
  return { root: replaceNode(root, cellId, gapCell), selectedCellId: cellId };
};

/** Giữ đố, lắp kính lại theo cấu hình kính của ô ngay phía trên (nhóm ô thì lấy ô dưới cùng) */
export const restoreFootGapGlass = (root: SceneCellNode, cellId: string): FootGapEdit | null => {
  const cell = findNode(root, cellId);
  if (!cell || !isFootGapCell(cell)) return null;
  const siblings = findParentNode(root, cellId)?.children ?? [];
  const above = siblings[siblings.findIndex((c) => c.id === cellId) - 1];
  const glassCell: SceneCellNode = {
    ...cell,
    ...(above ? pickGlassConfig(getBottomLeaf(above)) : {}),
    paneType: 'glass',
  };
  return { root: replaceNode(root, cellId, glassCell), selectedCellId: cellId };
};

/** Bỏ ô hở chân cùng đố của nó, gộp phần đó vào ô ngay phía trên */
export const removeFootGap = (root: SceneCellNode, cellId: string): FootGapEdit | null => {
  const cell = findNode(root, cellId);
  if (!cell || !isFootGapCell(cell)) return null;
  const parent = findParentNode(root, cellId);
  const siblings = parent?.children ?? [];
  const index = siblings.findIndex((c) => c.id === cellId);
  const above = siblings[index - 1];
  if (!parent || parent.splitDirection !== 'horizontal' || !above) return restoreFootGapGlass(root, cellId);

  if (siblings.length > 2) {
    const mergedH = formatReferenceValue(above.h + cell.h);
    const merged = { ...rescaleTree(above, 1, mergedH / (above.h || 1)), w: above.w, h: mergedH };
    const children = siblings.filter((c) => c.id !== cellId).map((c) => (c.id === above.id ? merged : c));
    return {
      root: replaceNode(root, parent.id, { ...parent, children }),
      selectedCellId: getBottomLeaf(merged).id,
    };
  }

  // Còn đúng một ô: nút cha nhận toàn bộ nội dung ô trên, chỉ giữ phần thuộc vị trí / khung bao của mình
  const parentContext = findCell(root, parent.id)?.context ?? ROOT_CONTEXT;
  const isFrameUnit =
    !parentContext.parent || Boolean(parent.isFrameUnit) || parentContext.parent.splitType === 'coupling';
  const absorbed = rescaleTree(above, parent.w / (above.w || 1), parent.h / (above.h || 1));
  const merged: SceneCellNode = {
    ...omitFields(absorbed, FRAME_FIELDS),
    ...pickFields(parent, isFrameUnit ? [...FRAME_FIELDS, ...FRAME_UNIT_FIELDS] : FRAME_FIELDS),
    id: parent.id,
    w: parent.w,
    h: parent.h,
  };
  return { root: replaceNode(root, parent.id, merged), selectedCellId: getBottomLeaf(merged).id };
};
