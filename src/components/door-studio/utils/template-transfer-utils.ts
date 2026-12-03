/**
 * Đổi mẫu cửa trong Door Studio mà giữ số đang vẽ:
 * - Cánh và ô fix cửa đang vẽ đã có thì giữ kích thước; phần chỉ mẫu mới có thì theo số lưu trong mẫu.
 * - Tổng W×H bằng các phần cộng lại.
 * - Giữ thêm cao độ khóa, màu nhôm, màu phụ kiện và kính đã chọn.
 * - Chế độ 'keepSize': giữ đúng tổng W×H đang vẽ, mẫu mới co giãn theo tỉ lệ bố cục của mẫu.
 */
import type { StudioDesignSnapshot } from '../studio-modal-types';
import type { SceneCellNode } from '../studio-types';
import { ensureRootCellDimensions, isFootGapCell, pickGlassConfig, rescaleTree } from './door-tree-utils';
import { getFootGapLimits, setFootGapHeight } from './foot-gap-utils';

/** Mép lệch nhau không quá ngần này (mm, do làm tròn) được coi là cùng một đường chia */
const EDGE_TOLERANCE_MM = 5;
/** Số cánh của các kiểu mở khai trên một ô lá duy nhất */
const MULTI_SASH_COUNTS: Record<string, number> = {
  swing_double: 2,
  sliding_2: 2,
  sliding_4: 4,
  folding_4: 4,
  folding_6: 6,
};

type Axis = 'x' | 'y';

interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Ô đơn vị: ô kính / fix hoặc một cánh (kể cả cánh có đố chia bên trong) */
interface UnitCell extends Rect {
  node: SceneCellNode;
}

/** Một cánh vật lý (ô 2 cánh được tách thành 2 chỗ) */
interface SashSlot extends Rect {
  unit: UnitCell;
}

interface DesignLayout {
  units: UnitCell[];
  sashes: SashSlot[];
  /** Khung bao quanh toàn bộ cánh; null khi bộ cửa không có cánh */
  block: Rect | null;
  edges: Record<Axis, number[]>;
}

export interface TemplateApplyResult {
  systemConfig: Record<string, unknown>;
  width: number;
  height: number;
  /** Cửa đang vẽ có ô hở chân nhưng kết quả theo mẫu không còn */
  lostFootGap: boolean;
}

const isSashNode = (node: SceneCellNode): boolean => Boolean(node.sashType) && node.sashType !== 'fixed';

const isUnitNode = (node: SceneCellNode): boolean =>
  !node.children || node.children.length === 0 || node.splitType === 'sash_mullion';

const getChildRects = (node: SceneCellNode, rect: Rect): Rect[] => {
  let offset = 0;
  return (node.children ?? []).map((child) => {
    if (node.splitDirection === 'vertical') {
      const x0 = rect.x0 + offset;
      offset += child.w;
      return { ...rect, x0, x1: x0 + child.w };
    }
    if (node.splitDirection === 'horizontal') {
      const y0 = rect.y0 + offset;
      offset += child.h;
      return { ...rect, y0, y1: y0 + child.h };
    }
    return rect;
  });
};

const collectUnits = (node: SceneCellNode, rect: Rect): UnitCell[] => {
  if (isUnitNode(node)) return [{ ...rect, node }];
  const childRects = getChildRects(node, rect);
  return (node.children ?? []).flatMap((child, idx) => collectUnits(child, childRects[idx]));
};

const toSashSlots = (unit: UnitCell): SashSlot[] => {
  if (!isSashNode(unit.node)) return [];
  const count = MULTI_SASH_COUNTS[unit.node.sashType] ?? 1;
  const slotWidth = (unit.x1 - unit.x0) / count;
  return Array.from({ length: count }, (_, idx) => ({
    unit,
    x0: Math.round(unit.x0 + slotWidth * idx),
    x1: Math.round(unit.x0 + slotWidth * (idx + 1)),
    y0: unit.y0,
    y1: unit.y1,
  }));
};

/** Thứ tự ghép: hàng dưới trước, trong cùng hàng từ trái sang phải */
const compareBottomLeft = (a: Rect, b: Rect): number =>
  Math.abs(a.y1 - b.y1) > EDGE_TOLERANCE_MM ? b.y1 - a.y1 : a.x0 - b.x0;

/** Gộp các mép gần nhau thành danh sách đường chia tăng dần, 2 đầu đúng bằng 0 và tổng */
const mergeEdges = (values: number[], total: number): number[] => {
  const merged = [0];
  for (const value of [...values].sort((a, b) => a - b)) {
    if (value - merged[merged.length - 1] > EDGE_TOLERANCE_MM && total - value > EDGE_TOLERANCE_MM) {
      merged.push(value);
    }
  }
  merged.push(total);
  return merged;
};

const edgeIndex = (edges: number[], value: number): number =>
  edges.reduce((best, edge, idx) => (Math.abs(edge - value) < Math.abs(edges[best] - value) ? idx : best), 0);

const buildLayout = (root: SceneCellNode): DesignLayout => {
  const units = collectUnits(root, { x0: 0, x1: root.w, y0: 0, y1: root.h });
  const sashes = units.flatMap(toSashSlots).sort(compareBottomLeft);
  const block = sashes.length
    ? {
        x0: Math.min(...sashes.map((s) => s.x0)),
        x1: Math.max(...sashes.map((s) => s.x1)),
        y0: Math.min(...sashes.map((s) => s.y0)),
        y1: Math.max(...sashes.map((s) => s.y1)),
      }
    : null;
  const cells: Rect[] = [...units, ...sashes];
  return {
    units,
    sashes,
    block,
    edges: {
      x: mergeEdges(cells.flatMap((c) => [c.x0, c.x1]), root.w),
      y: mergeEdges(cells.flatMap((c) => [c.y0, c.y1]), root.h),
    },
  };
};

const spanOf = (rect: Rect, axis: Axis): [number, number] =>
  axis === 'x' ? [rect.x0, rect.x1] : [rect.y0, rect.y1];

/**
 * Kích thước các dải KHÔNG thuộc cánh nào theo một trục, chia 3 vùng: trước cụm cánh (trái / trên),
 * xen giữa các cánh, sau cụm cánh (phải / dưới). Mỗi vùng xếp từ phía sát cụm cánh ra ngoài.
 */
const collectFixedTracks = (layout: DesignLayout, axis: Axis) => {
  const edges = layout.edges[axis];
  const zones = { before: [] as number[], inner: [] as number[], after: [] as number[] };
  if (!layout.block) return zones;
  const [blockStart, blockEnd] = spanOf(layout.block, axis);
  for (let idx = 0; idx < edges.length - 1; idx++) {
    const middle = (edges[idx] + edges[idx + 1]) / 2;
    if (middle < blockStart) zones.before.unshift(idx);
    else if (middle > blockEnd) zones.after.push(idx);
    else {
      const isCoveredBySash = layout.sashes.some((sash) => {
        const [start, end] = spanOf(sash, axis);
        return middle > start && middle < end;
      });
      if (!isCoveredBySash) zones.inner.push(idx);
    }
  }
  return zones;
};

/** Tính vị trí mới của từng đường chia của mẫu theo một trục */
const solveAxis = (template: DesignLayout, current: DesignLayout, axis: Axis): number[] => {
  const edges = template.edges[axis];
  const sizes = edges.slice(1).map((edge, idx) => edge - edges[idx]);
  const locked = sizes.map(() => false);

  /** Ép tổng các dải [from, to) bằng `target`, chỉ chỉnh những dải chưa bị khóa */
  const lockSpan = (from: number, to: number, target: number) => {
    const span = Array.from({ length: to - from }, (_, i) => from + i);
    const free = span.filter((i) => !locked[i]);
    const rest = target - span.filter((i) => locked[i]).reduce((sum, i) => sum + sizes[i], 0);
    const freeTotal = free.reduce((sum, i) => sum + sizes[i], 0);
    if (free.length === 0 || rest <= 0 || freeTotal <= 0) return;
    free.forEach((i) => {
      sizes[i] = (sizes[i] * rest) / freeTotal;
      locked[i] = true;
    });
  };

  // 1. Cánh có tương ứng giữ đúng kích thước đang vẽ
  template.sashes.slice(0, current.sashes.length).forEach((sash, idx) => {
    const [start, end] = spanOf(sash, axis);
    const [oldStart, oldEnd] = spanOf(current.sashes[idx], axis);
    lockSpan(edgeIndex(edges, start), edgeIndex(edges, end), oldEnd - oldStart);
  });

  // 2. Dải fix đã có trên cửa đang vẽ giữ kích thước; dải chỉ mẫu mới có thì giữ số của mẫu
  const templateZones = collectFixedTracks(template, axis);
  const currentZones = collectFixedTracks(current, axis);
  const currentEdges = current.edges[axis];
  (['before', 'inner', 'after'] as const).forEach((zone) => {
    templateZones[zone].forEach((trackIdx, order) => {
      const oldIdx = currentZones[zone][order];
      if (oldIdx !== undefined) lockSpan(trackIdx, trackIdx + 1, currentEdges[oldIdx + 1] - currentEdges[oldIdx]);
    });
  });

  return sizes.reduce<number[]>((positions, size) => [...positions, positions[positions.length - 1] + size], [0])
    .map(Math.round);
};

type FixZone = 'top' | 'bottom' | 'left' | 'right' | 'inner';

const getFixZone = (unit: UnitCell, block: Rect | null): FixZone => {
  if (!block) return 'inner';
  if (unit.y1 <= block.y0 + EDGE_TOLERANCE_MM) return 'top';
  if (unit.y0 >= block.y1 - EDGE_TOLERANCE_MM) return 'bottom';
  if (unit.x1 <= block.x0 + EDGE_TOLERANCE_MM) return 'left';
  if (unit.x0 >= block.x1 - EDGE_TOLERANCE_MM) return 'right';
  return 'inner';
};

/** Ghép ô của mẫu với ô đang vẽ: cánh theo thứ tự cánh, ô fix theo vị trí quanh cụm cánh */
const matchUnits = (template: DesignLayout, current: DesignLayout): Map<SceneCellNode, SceneCellNode> => {
  const matches = new Map<SceneCellNode, SceneCellNode>();
  template.sashes.slice(0, current.sashes.length).forEach((sash, idx) => {
    if (!matches.has(sash.unit.node)) matches.set(sash.unit.node, current.sashes[idx].unit.node);
  });
  // Ô hở chân để trống, không phải ô fix để ghép: chiều cao của nó được áp riêng
  const groupFixed = (layout: DesignLayout, zone: FixZone) =>
    layout.units
      .filter((u) => !isSashNode(u.node) && !isFootGapCell(u.node) && getFixZone(u, layout.block) === zone)
      .sort(compareBottomLeft);
  (['top', 'bottom', 'left', 'right', 'inner'] as const).forEach((zone) => {
    const currentCells = groupFixed(current, zone);
    groupFixed(template, zone).forEach((unit, idx) => {
      if (currentCells[idx]) matches.set(unit.node, currentCells[idx].node);
    });
  });
  return matches;
};

/** Các tấm kính / pano của một ô: ô con khi cánh có đố chia, ngược lại là chính nó */
const getPanes = (node: SceneCellNode): SceneCellNode[] => (node.children?.length ? node.children : [node]);

const isGlassPane = (node: SceneCellNode): boolean => (node.paneType ?? 'glass') === 'glass';

const hasChosenGlass = (node: SceneCellNode): boolean =>
  isGlassPane(node) && (node.glassId != null || Boolean(node.extraGlasses?.length));

/** Phần tử chung nếu mọi ô đang vẽ cùng một giá trị, ngược lại undefined */
const findUniform = <T,>(items: T[], toKey: (item: T) => string): T | undefined =>
  items.length > 0 && items.every((item) => toKey(item) === toKey(items[0])) ? items[0] : undefined;

/** Đưa cao độ khóa, kính và vị trí đố trong cánh của cửa đang vẽ sang các ô của mẫu */
const createSettingsCarrier = (current: DesignLayout, matches: Map<SceneCellNode, SceneCellNode>) => {
  const currentGlassPanes = current.units.flatMap((u) => getPanes(u.node)).filter(isGlassPane);
  const uniformGlass = findUniform(currentGlassPanes, (pane) => JSON.stringify(pickGlassConfig(pane)));
  const uniformHandle = findUniform(
    current.sashes.map((s) => s.unit.node.handleHeight).filter((height): height is number => Boolean(height)),
    String
  );

  const applyGlass = (pane: SceneCellNode, source: SceneCellNode | undefined): SceneCellNode => {
    const glassSource = source ?? uniformGlass;
    if (!isGlassPane(pane) || !glassSource || !hasChosenGlass(glassSource)) return pane;
    return { ...pane, ...pickGlassConfig(glassSource) };
  };

  return (templateNode: SceneCellNode, sized: SceneCellNode): SceneCellNode => {
    const source = matches.get(templateNode);
    let next = sized;

    if (isSashNode(next)) {
      const handleHeight = source?.handleHeight || uniformHandle;
      if (handleHeight) next = { ...next, handleHeight };
    }

    const oldMullions = source?.sashMullions;
    const newMullions = next.sashMullions;
    if (source && oldMullions && newMullions && oldMullions.direction === newMullions.direction &&
      oldMullions.positions?.length === newMullions.positions?.length) {
      const resized = rescaleTree(source, next.w / (source.w || 1), next.h / (source.h || 1));
      next = {
        ...next,
        sashMullions: { ...newMullions, positions: resized.sashMullions?.positions ?? newMullions.positions },
        children: next.children?.map((child, idx) => {
          const old = resized.children?.[idx];
          return old ? { ...child, w: old.w, h: old.h } : child;
        }),
      };
    }

    if (!next.children?.length) return applyGlass(next, source && getPanes(source)[0]);
    const sourcePanes = source ? getPanes(source) : [];
    return {
      ...next,
      children: next.children.map((pane, idx) =>
        applyGlass(pane, sourcePanes[idx] ?? (sourcePanes.length === 1 ? sourcePanes[0] : undefined))
      ),
    };
  };
};

/** keepParts: giữ kích thước từng cánh / ô fix (tổng có thể đổi). keepSize: giữ tổng W×H đang vẽ */
export type TemplateTransferMode = 'keepParts' | 'keepSize';

export const applyTemplateKeepingDesign = (
  templateConfig: Record<string, unknown>,
  design: StudioDesignSnapshot,
  mode: TemplateTransferMode = 'keepParts'
): TemplateApplyResult => {
  const config = structuredClone(templateConfig);
  const colors = {
    ...(design.aluminumColor ? { aluminumColor: design.aluminumColor } : {}),
    ...(design.hardwareColor ? { hardwareColor: design.hardwareColor } : {}),
  };
  const designGapHeight = getFootGapLimits(design.rootCell)?.heightMm;
  const toResult = (width: number, height: number, rootCell?: SceneCellNode): TemplateApplyResult => ({
    systemConfig: { ...config, ...colors, ...(rootCell ? { rootCell } : {}), w: width, h: height, width, height },
    width,
    height,
    lostFootGap: designGapHeight !== undefined && !(rootCell && getFootGapLimits(rootCell)),
  });

  const rawRoot = config.rootCell as SceneCellNode | undefined;
  if (!rawRoot) return toResult(design.w, design.h);

  const templateW = Number(config.w) || Number(config.width) || rawRoot.w || design.w;
  const templateH = Number(config.h) || Number(config.height) || rawRoot.h || design.h;
  const templateRoot = ensureRootCellDimensions(rawRoot, templateW, templateH);
  // Hở chân giữ chiều cao của cửa đang vẽ, cửa đang vẽ không có thì giữ của mẫu
  const gapHeight = designGapHeight ?? getFootGapLimits(templateRoot)?.heightMm;
  const applyGapHeight = (root: SceneCellNode): SceneCellNode =>
    gapHeight === undefined ? root : setFootGapHeight(root, gapHeight);
  const template = buildLayout(templateRoot);
  const current = buildLayout(ensureRootCellDimensions(design.rootCell, design.w, design.h));
  const carrySettings = createSettingsCarrier(
    current,
    template.block && current.block ? matchUnits(template, current) : new Map()
  );

  // Giữ tổng W×H (chọn keepSize, hoặc một bên không có cánh như cửa chưa vẽ, vách kính): chia theo tỉ lệ của mẫu
  if (mode === 'keepSize' || !template.block || !current.block) {
    const scaled = ensureRootCellDimensions(templateRoot, design.w, design.h);
    const applyToUnits = (node: SceneCellNode): SceneCellNode =>
      isUnitNode(node) ? carrySettings(node, node) : { ...node, children: node.children?.map(applyToUnits) };
    return toResult(design.w, design.h, applyGapHeight(applyToUnits(scaled)));
  }

  const positions = { x: solveAxis(template, current, 'x'), y: solveAxis(template, current, 'y') };
  const mapEdge = (axis: Axis, value: number) => positions[axis][edgeIndex(template.edges[axis], value)];

  const rebuild = (node: SceneCellNode, rect: Rect): SceneCellNode => {
    const w = Math.max(1, mapEdge('x', rect.x1) - mapEdge('x', rect.x0));
    const h = Math.max(1, mapEdge('y', rect.y1) - mapEdge('y', rect.y0));
    if (isUnitNode(node)) {
      return carrySettings(node, rescaleTree(node, w / (node.w || 1), h / (node.h || 1)));
    }
    const childRects = getChildRects(node, rect);
    return { ...node, w, h, children: node.children?.map((child, idx) => rebuild(child, childRects[idx])) };
  };

  const rootCell = applyGapHeight(rebuild(templateRoot, { x0: 0, x1: templateRoot.w, y0: 0, y1: templateRoot.h }));
  return toResult(rootCell.w, rootCell.h, rootCell);
};
