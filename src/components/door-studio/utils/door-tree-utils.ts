import { SceneCellNode, SashOpenType } from '../studio-types';
import { getSashLayout } from '../core/sash-layout-catalog';

export const updateNode = (
  root: SceneCellNode,
  id: string,
  updates: Partial<SceneCellNode>
): SceneCellNode => {
  if (root.id === id) return { ...root, ...updates };
  if (root.children) {
    return { ...root, children: root.children.map((c) => updateNode(c, id, updates)) };
  }
  return root;
};

export const findNode = (root: SceneCellNode, id: string): SceneCellNode | null => {
  if (root.id === id) return root;
  if (root.children) {
    for (const c of root.children) {
      const f = findNode(c, id);
      if (f) return f;
    }
  }
  return null;
};

export const findParentNode = (root: SceneCellNode, id: string): SceneCellNode | null => {
  if (root.children) {
    if (root.children.some((c) => c.id === id)) return root;
    for (const c of root.children) {
      const p = findParentNode(c, id);
      if (p) return p;
    }
  }
  return null;
};

export const createDefaultRootCell = (width = 1400, height = 1600): SceneCellNode => ({
  id: 'root',
  w: width,
  h: height,
  sashType: 'fixed',
  paneType: 'glass',
  children: [],
});

export function pickLeafOverrides(node?: SceneCellNode | null): Partial<SceneCellNode> {
  if (!node) return {};
  return {
    seriesIdOverride: node.seriesIdOverride,
    sashProfileIdOverride: node.sashProfileIdOverride,
    sashTopProfileIdOverride: node.sashTopProfileIdOverride,
    sashBottomProfileIdOverride: node.sashBottomProfileIdOverride,
    sashLeftProfileIdOverride: node.sashLeftProfileIdOverride,
    sashRightProfileIdOverride: node.sashRightProfileIdOverride,
    sashCornerJointOverride: node.sashCornerJointOverride,
    beadProfileIdOverride: node.beadProfileIdOverride,
    openBottomOverride: node.openBottomOverride,
    hasBottomFrameOverride: node.hasBottomFrameOverride,
    reversalOverride: node.reversalOverride,
    hasFrameReversalOverride: node.hasFrameReversalOverride,
    reversalProfileIdOverride: node.reversalProfileIdOverride,
    reversalOffsetMmOverride: node.reversalOffsetMmOverride,
  };
}

export function pickGlassConfig(node?: SceneCellNode | null): Partial<SceneCellNode> {
  if (!node) return {};
  return {
    glassId: node.glassId,
    glassName: node.glassName,
    glassThickness: node.glassThickness,
    glassSplitCount: node.glassSplitCount,
    glassVisualEffect: node.glassVisualEffect,
    glassVisualEffectOverride: node.glassVisualEffectOverride,
    glassVisualColor: node.glassVisualColor,
    extraGlasses: node.extraGlasses?.map((g) => ({ ...g })),
  };
}

export interface EnclosingFrameUnitInfo {
  unitNode: SceneCellNode;
  isCoupledSubFrame: boolean;
  unitLabel: string;
}

export function findEnclosingFrameUnit(
  root: SceneCellNode,
  targetId: string
): EnclosingFrameUnitInfo | null {
  const findPath = (curr: SceneCellNode, path: SceneCellNode[]): SceneCellNode[] | null => {
    if (curr.id === targetId) return [...path, curr];
    if (curr.children) {
      for (const child of curr.children) {
        const found = findPath(child, [...path, curr]);
        if (found) return found;
      }
    }
    return null;
  };
  const path = findPath(root, []);
  if (!path || path.length === 0) return null;

  for (let i = path.length - 1; i >= 1; i--) {
    const node = path[i];
    const parent = path[i - 1];
    if (node.isFrameUnit || parent.splitType === 'coupling') {
      const idx = parent.children ? parent.children.findIndex((c) => c.id === node.id) : 0;
      return {
        unitNode: node,
        isCoupledSubFrame: true,
        unitLabel: `Khối khung #${idx + 1} (${Math.round(node.w)}×${Math.round(node.h)} mm)`,
      };
    }
  }

  return {
    unitNode: root,
    isCoupledSubFrame: false,
    unitLabel: `Khung bao chính (${Math.round(root.w)}×${Math.round(root.h)} mm)`,
  };
}

export const FOOT_GAP_PANE_TYPE = 'void';
/** Chiều cao tối thiểu (mm) của chính ô hở chân (khớp backend FOOT_GAP_MIN_MM) */
export const FOOT_GAP_MIN_MM = 10;
/** Chiều cao tối thiểu (mm) của ô phía trên ô hở chân và của các ô co giãn còn lại (khớp backend FOOT_GAP_ABOVE_MIN_MM) */
export const FOOT_GAP_ABOVE_MIN_MM = 100;

/** Ô hở chân: ô lá để trống. Node cha còn sót 'void' không tính, để không mở đáy cả cây con */
export const isFootGapCell = (node: SceneCellNode): boolean =>
  node.paneType === FOOT_GAP_PANE_TYPE && !node.children?.length;

/** Chiều cao tối thiểu của một ô theo trục h: ô hở chân 10mm, các ô còn lại 100mm */
const minCellSpan = (node: SceneCellNode, axis: 'w' | 'h'): number =>
  axis === 'h' && isFootGapCell(node) ? FOOT_GAP_MIN_MM : FOOT_GAP_ABOVE_MIN_MM;

/**
 * Cận tối thiểu của cặp (ô trên, ô hở chân) quanh một đố ngang, dùng chung cho kéo đố và hộp thoại đố.
 * Trả null khi cặp không có ô hở chân hoặc tổng quá nhỏ (khi đó dùng cận chung của đố).
 */
export const getFootGapPairMins = (
  nextIsFootGap: boolean,
  totalDim: number
): { first: number; second: number } | null =>
  nextIsFootGap && totalDim >= FOOT_GAP_ABOVE_MIN_MM + FOOT_GAP_MIN_MM
    ? { first: FOOT_GAP_ABOVE_MIN_MM, second: FOOT_GAP_MIN_MM }
    : null;

/**
 * Chia chiều cao cho các hàng của một phép chia ngang. Ô hở chân giữ nguyên chiều cao (kích thước tuyệt đối),
 * các ô còn lại chia phần còn lại theo tỉ lệ. Trả null khi không có ô hở chân hoặc phần còn lại không đủ
 * chỗ: khi đó cả hàng chia theo tỉ lệ như bình thường.
 */
const resolveFootGapRowSpans = (children: SceneCellNode[], targetSpan: number): number[] | null => {
  const isFixedRow = (c: SceneCellNode) => isFootGapCell(c) && c.h > 0;
  const fixed = children.filter(isFixedRow);
  const others = children.filter((c) => !isFixedRow(c));
  // Làm tròn mm giống backend để hai bên ra cùng một số
  const rest = targetSpan - fixed.reduce((sum, c) => sum + Math.round(c.h), 0);
  if (fixed.length === 0 || others.length === 0 || rest < FOOT_GAP_ABOVE_MIN_MM * others.length) return null;

  const totalWeight = others.reduce((sum, c) => sum + (c.h || 1), 0);
  const lastOther = others[others.length - 1];
  let accumulated = 0;
  return children.map((c) => {
    if (isFixedRow(c)) return Math.round(c.h);
    const span =
      c === lastOther
        ? Math.max(1, rest - accumulated)
        : Math.max(1, Math.round((rest * (c.h || 1)) / totalWeight));
    accumulated += span;
    return span;
  });
};

export const rescaleTree = (node: SceneCellNode, scaleX: number, scaleY: number): SceneCellNode => {
  const newW = Math.max(1, Math.round(node.w * scaleX));
  const newH = Math.max(1, Math.round(node.h * scaleY));

  let nextChildren: SceneCellNode[] | undefined;
  if (node.children && node.children.length > 0) {
    const count = node.children.length;
    const isVert = node.splitDirection === 'vertical';
    const isHoriz = node.splitDirection === 'horizontal';

    if (isVert || isHoriz) {
      const targetSpan = isVert ? newW : newH;
      const totalWeight = node.children.reduce((sum, c) => sum + ((isVert ? c.w : c.h) || 1), 0);
      const footGapSpans = isHoriz ? resolveFootGapRowSpans(node.children, targetSpan) : null;
      let accumulated = 0;

      nextChildren = node.children.map((c, idx) => {
        const isLast = idx === count - 1;
        const weight = (isVert ? c.w : c.h) || 1;
        const ratio = totalWeight > 0 ? weight / totalWeight : 1 / count;
        const childSpan =
          footGapSpans?.[idx] ??
          (isLast
            ? Math.max(1, targetSpan - accumulated)
            : Math.max(1, Math.round(targetSpan * ratio)));
        accumulated += childSpan;

        const targetChildW = isVert ? childSpan : newW;
        const targetChildH = isVert ? newH : childSpan;
        const childScaleX = targetChildW / (c.w || 1);
        const childScaleY = targetChildH / (c.h || 1);
        const scaledChild = rescaleTree(c, childScaleX, childScaleY);
        return {
          ...scaledChild,
          w: targetChildW,
          h: targetChildH,
        };
      });
    } else {
      nextChildren = node.children.map((c) => rescaleTree(c, scaleX, scaleY));
    }
  }

  let nextSashMullions = node.sashMullions;
  if (node.sashMullions?.positions && node.sashMullions.positions.length > 0) {
    const isSmVert = node.sashMullions.direction === 'vertical';
    const smTargetSpan = isSmVert ? newW : newH;
    const smCount = node.sashMullions.positions.length;
    const smTotal = node.sashMullions.positions.reduce((s, p) => s + (p || 1), 0);
    let smAcc = 0;
    const scaledPositions = node.sashMullions.positions.map((p, idx) => {
      const isLast = idx === smCount - 1;
      const ratio = smTotal > 0 ? (p || 1) / smTotal : 1 / smCount;
      const val = isLast
        ? Math.max(1, smTargetSpan - smAcc)
        : Math.max(1, Math.round(smTargetSpan * ratio));
      smAcc += val;
      return val;
    });
    nextSashMullions = {
      ...node.sashMullions,
      positions: scaledPositions,
    };
  }

  return {
    ...node,
    w: newW,
    h: newH,
    children: nextChildren,
    sashMullions: nextSashMullions,
  };
};

const hasTreeDimensionMismatch = (
  curr: SceneCellNode,
  expectedW: number,
  expectedH: number
): boolean => {
  if (Math.abs((curr.w || 0) - expectedW) >= 1 || Math.abs((curr.h || 0) - expectedH) >= 1) {
    return true;
  }
  if (curr.children && curr.children.length > 0) {
    const isVert = curr.splitDirection === 'vertical';
    const isHoriz = curr.splitDirection === 'horizontal';
    if (isVert || isHoriz) {
      const expectedSpan = isVert ? expectedW : expectedH;
      const childrenSum = curr.children.reduce((sum, c) => sum + ((isVert ? c.w : c.h) || 0), 0);
      if (Math.abs(childrenSum - expectedSpan) >= 1) {
        return true;
      }
      return curr.children.some((c) =>
        hasTreeDimensionMismatch(c, isVert ? c.w || 1 : expectedW, isVert ? expectedH : c.h || 1)
      );
    }
  }
  return false;
};

export const ensureRootCellDimensions = (
  node: SceneCellNode,
  targetW: number,
  targetH: number
): SceneCellNode => {
  const safeW = Math.max(1, Math.round(targetW || node.w || 1400));
  const safeH = Math.max(1, Math.round(targetH || node.h || 1600));
  const curW = node.w || safeW;
  const curH = node.h || safeH;

  if (!hasTreeDimensionMismatch(node, safeW, safeH)) {
    return node;
  }

  return rescaleTree({ ...node, w: curW, h: curH }, safeW / curW, safeH / curH);
};

export const createSplitChildren = (
  parentId: string,
  totalW: number,
  totalH: number,
  count: number,
  direction: 'vertical' | 'horizontal',
  defaultSashType: SashOpenType = 'fixed',
  sourceGlassConfig?: Partial<SceneCellNode>,
  /** Nhịp từng ô (cân bằng kính); bỏ trống hoặc sai số lượng/tổng thì chia đều như cũ */
  spans?: number[]
): SceneCellNode[] => {
  const isVert = direction === 'vertical';
  const span = isVert ? totalW : totalH;
  const basePart = Math.floor(span / count);
  const useSpans =
    spans && spans.length === count && spans.reduce((acc, v) => acc + v, 0) === span ? spans : undefined;
  let accumulated = 0;

  return Array.from({ length: count }, (_, i) => {
    const isLast = i === count - 1;
    const currentSpan = useSpans ? useSpans[i] : isLast ? span - accumulated : basePart;
    accumulated += currentSpan;

    const clonedGlassConfig: Partial<SceneCellNode> | undefined = sourceGlassConfig
      ? {
          ...sourceGlassConfig,
          ...(sourceGlassConfig.extraGlasses !== undefined
            ? { extraGlasses: sourceGlassConfig.extraGlasses.map((g) => ({ ...g })) }
            : {}),
        }
      : undefined;

    return {
      ...clonedGlassConfig,
      id: `${parentId}_c${i}_${crypto.randomUUID().slice(0, 8)}`,
      w: isVert ? currentSpan : totalW,
      h: isVert ? totalH : currentSpan,
      sashType: defaultSashType,
      paneType: 'glass',
    };
  });
};

/**
 * Đồng bộ kiểu cánh cho cụm cửa hoặc chuyển đổi giữa cửa 2 cánh và cửa 1 cánh / vách cố định
 */
export const applySashTypeToCluster = (
  root: SceneCellNode,
  targetId: string,
  newSashType: SashOpenType
): { updatedRoot: SceneCellNode; nextSelectedId?: string } => {
  const targetNode = findNode(root, targetId);
  if (!targetNode) return { updatedRoot: root };

  const parentNode = findParentNode(root, targetId);
  const layout = getSashLayout(newSashType);

  // 1. Nhận diện cụm cánh (sash cluster):
  const isParentCluster =
    parentNode &&
    parentNode.children &&
    parentNode.children.length >= 2 &&
    (parentNode.splitType === 'sash_pair' ||
      parentNode.sashType === 'swing_double' ||
      Boolean(parentNode.sashLayout));

  const isTargetCluster =
    targetNode.children &&
    targetNode.children.length >= 2 &&
    (targetNode.splitType === 'sash_pair' ||
      targetNode.sashType === 'swing_double' ||
      Boolean(targetNode.sashLayout));

  const clusterContainer = isParentCluster ? parentNode : isTargetCluster ? targetNode : null;
  const activeContainer = clusterContainer || targetNode;

  // 2. NẾU LÀ CẤU HÌNH TRONG CATALOG (50+ KIỂU CÁNH WINDOVA)
  if (layout) {
    // 2.1: Cấu hình nhiều cánh (N >= 2)
    if (layout.sashes.length > 1) {
      const isVert = layout.layouter !== 'sliding-vertical' && layout.layouter !== 'v-equal';
      const N = layout.sashes.length;
      let sumSpan = 0;
      let defaultSelectedId: string | undefined;

      const newChildren: SceneCellNode[] = layout.sashes.map((sashDef, idx) => {
        const isLast = idx === N - 1;
        const totalSpan = isVert ? activeContainer.w : activeContainer.h;
        const span = isLast ? totalSpan - sumSpan : Math.round(totalSpan / N);
        sumSpan += span;

        const cw = isVert ? span : activeContainer.w;
        const ch = !isVert ? span : activeContainer.h;
        const dirStr = Array.isArray(sashDef.huongMo) ? sashDef.huongMo.join(',') : sashDef.huongMo;
        const childId = `${activeContainer.id}_sash_${idx}_${crypto.randomUUID().slice(0, 8)}`;

        if (sashDef.hasHandle && !defaultSelectedId) {
          defaultSelectedId = childId;
        }

        return {
          ...pickLeafOverrides(targetNode),
          ...pickGlassConfig(targetNode),
          id: childId,
          w: cw,
          h: ch,
          sashType: dirStr,
          paneType: targetNode.paneType || 'glass',
          hasLock: sashDef.hasHandle,
          handleHeight: sashDef.hasHandle ? Math.round(ch / 2) : undefined,
          handleType: sashDef.hasHandle
            ? ((sashDef.handleType as SceneCellNode['handleType']) || 'lever')
            : undefined,
          sashZIndex: sashDef.zIndex,
          sashArrow: sashDef.arrowType,
          sashJoiner: sashDef.joiner,
          sashJoinerPair: sashDef.joinerPair,
          sashHingeSymbol: sashDef.hingeSymbol,
        };
      });

      return {
        updatedRoot: updateNode(root, activeContainer.id, {
          sashType: newSashType,
          sashLayout: layout.id,
          splitDirection: isVert ? 'vertical' : 'horizontal',
          splitType: 'sash_pair',
          children: newChildren,
        }),
        nextSelectedId: defaultSelectedId || newChildren[0]?.id,
      };
    }

    // 2.2: Cấu hình 1 cánh đơn trong Catalog
    const singleDef = layout.sashes[0];
    const dirStr = Array.isArray(singleDef.huongMo) ? singleDef.huongMo.join(',') : singleDef.huongMo;
    const singleGlassSource =
      targetNode.glassId !== undefined ||
      targetNode.glassName !== undefined ||
      targetNode.extraGlasses !== undefined
        ? targetNode
        : activeContainer;
    const mergedNode: SceneCellNode = {
      ...activeContainer,
      ...pickLeafOverrides(targetNode),
      ...pickGlassConfig(singleGlassSource),
      sashType: dirStr,
      sashLayout: layout.id,
      splitDirection: undefined,
      splitType: undefined,
      children: [],
      paneType: targetNode.paneType || activeContainer.paneType || 'glass',
      hasLock: singleDef.hasHandle,
      handleHeight: singleDef.hasHandle ? Math.round(activeContainer.h / 2) : undefined,
      handleType: singleDef.hasHandle
        ? ((singleDef.handleType as SceneCellNode['handleType']) || 'lever')
        : undefined,
      sashZIndex: singleDef.zIndex,
      sashArrow: singleDef.arrowType,
      sashHingeSymbol: singleDef.hingeSymbol,
    };

    return {
      updatedRoot: updateNode(root, activeContainer.id, mergedNode),
      nextSelectedId: activeContainer.id,
    };
  }

  // 3. TƯƠNG THÍCH NGƯỢC CÁC KIỂU CÁNH TRUYỀN THỐNG (swing_double, fixed, swing_left...)
  if (clusterContainer && clusterContainer.children && clusterContainer.children.length >= 2) {
    const c0 = clusterContainer.children[0];
    const c1 = clusterContainer.children[1] || c0;

    if (newSashType === 'swing_double') {
      const updatedChildren: SceneCellNode[] = [
        { ...c0, sashType: 'swing_left', hasLock: false },
        { ...c1, sashType: 'swing_right', hasLock: true, handleHeight: Math.round(c1.h / 2), handleType: c1.handleType ?? 'lever' },
      ];
      return {
        updatedRoot: updateNode(root, clusterContainer.id, {
          sashType: 'swing_double',
          splitDirection: 'vertical',
          splitType: 'sash_pair',
          children: updatedChildren,
        }),
        nextSelectedId: targetId === c0.id ? c0.id : c1.id,
      };
    }

    const sashHasHandle = ['swing_left', 'swing_right', 'tilt_turn', 'awning', 'tilt', 'tilt_down', 'sliding'].includes(newSashType);
    const clusterGlassSource =
      targetNode.glassId !== undefined ||
      targetNode.glassName !== undefined ||
      targetNode.extraGlasses !== undefined
        ? targetNode
        : c0;
    const mergedNode: SceneCellNode = {
      ...clusterContainer,
      ...pickLeafOverrides(targetNode),
      ...pickGlassConfig(clusterGlassSource),
      sashType: newSashType,
      sashLayout: undefined,
      splitDirection: undefined,
      splitType: undefined,
      children: [],
      paneType: targetNode.paneType || c0.paneType || 'glass',
      hasLock: sashHasHandle,
      handleHeight: sashHasHandle ? Math.round(clusterContainer.h / 2) : undefined,
      handleType: sashHasHandle ? targetNode.handleType || c1.handleType || 'lever' : undefined,
    };

    return {
      updatedRoot: updateNode(root, clusterContainer.id, mergedNode),
      nextSelectedId: clusterContainer.id,
    };
  }

  // 4. Ô ĐƠN LẺ CHUYỂN SANG swing_double HOẶC ĐỔI KIỂU ĐƠN
  if (!clusterContainer && (!targetNode.children || targetNode.children.length === 0)) {
    if (newSashType === 'swing_double') {
      const halfW = Math.round(targetNode.w / 2);
      const newChildren: SceneCellNode[] = [
        {
          ...pickLeafOverrides(targetNode),
          ...pickGlassConfig(targetNode),
          id: `${targetNode.id}_c0_${crypto.randomUUID().slice(0, 8)}`,
          w: halfW,
          h: targetNode.h,
          sashType: 'swing_left',
          paneType: targetNode.paneType || 'glass',
          hasLock: false,
        },
        {
          ...pickLeafOverrides(targetNode),
          ...pickGlassConfig(targetNode),
          id: `${targetNode.id}_c1_${crypto.randomUUID().slice(0, 8)}`,
          w: targetNode.w - halfW,
          h: targetNode.h,
          sashType: 'swing_right',
          paneType: targetNode.paneType || 'glass',
          hasLock: true,
          handleHeight: Math.round(targetNode.h / 2),
          handleType: targetNode.handleType || 'lever',
        },
      ];
      return {
        updatedRoot: updateNode(root, targetNode.id, {
          sashType: newSashType,
          splitDirection: 'vertical',
          splitType: 'sash_pair',
          children: newChildren,
        }),
        nextSelectedId: newChildren[1].id,
      };
    }

    const sashHasHandle = ['swing_left', 'swing_right', 'tilt_turn', 'awning', 'tilt', 'tilt_down', 'sliding'].includes(newSashType);
    const updates: Partial<SceneCellNode> = {
      sashType: newSashType,
      sashLayout: undefined,
      hasLock: sashHasHandle,
      handleHeight: sashHasHandle ? Math.round(targetNode.h / 2) : undefined,
      handleType: sashHasHandle ? (targetNode.handleType ?? 'lever') : undefined,
    };
    return {
      updatedRoot: updateNode(root, targetId, updates),
      nextSelectedId: targetId,
    };
  }

  return { updatedRoot: root, nextSelectedId: targetId };
};

export const resolveAxisResizableCellId = (
  root: SceneCellNode,
  cellId: string,
  axis: 'w' | 'h'
): string => {
  const findPath = (curr: SceneCellNode, path: SceneCellNode[]): SceneCellNode[] | null => {
    const nextPath = [...path, curr];
    if (curr.id === cellId) return nextPath;
    if (curr.children) {
      for (const child of curr.children) {
        const found = findPath(child, nextPath);
        if (found) return found;
      }
    }
    return null;
  };

  const path = findPath(root, []);
  if (!path || path.length < 2) return cellId;

  const expectedDir = axis === 'w' ? 'vertical' : 'horizontal';
  for (let i = path.length - 1; i >= 1; i--) {
    if (path[i - 1].splitDirection === expectedDir) {
      return path[i].id;
    }
  }
  return cellId;
};

const resizeDirectCellInParent = (
  root: SceneCellNode,
  cellId: string,
  newValue: number,
  axis: 'w' | 'h'
): SceneCellNode => {
  if (!root.children || root.children.length === 0) return root;

  const childIdx = root.children.findIndex((c) => c.id === cellId);
  const isMatchingAxis =
    (axis === 'w' && root.splitDirection === 'vertical') ||
    (axis === 'h' && root.splitDirection === 'horizontal');

  if (childIdx >= 0 && isMatchingAxis) {
    const mins = root.children.map((c) => minCellSpan(c, axis));
    const minDim = mins[childIdx];
    const dims = root.children.map((c) => (axis === 'w' ? c.w : c.h));
    const currentSum = dims.reduce((sum, d) => sum + d, 0);
    const parentSpan = axis === 'w' ? root.w : root.h;
    const totalSum = parentSpan > 0 ? parentSpan : currentSum;
    const othersMin = mins.reduce((sum, m, i) => (i === childIdx ? sum : sum + m), 0);
    const maxAllowed = Math.max(minDim, totalSum - othersMin);
    const clamped = Math.max(minDim, Math.min(maxAllowed, newValue));
    let remainingDelta = (clamped - dims[childIdx]) + (currentSum - totalSum);

    const nextDims = [...dims];
    nextDims[childIdx] = clamped;

    const primarySibIdx = childIdx + 1 < root.children.length ? childIdx + 1 : childIdx - 1;
    const siblingOrder = [
      primarySibIdx,
      ...root.children.map((_, i) => i).filter((i) => i !== childIdx && i !== primarySibIdx),
    ];

    for (const sIdx of siblingOrder) {
      if (remainingDelta === 0) break;
      const curSibVal = nextDims[sIdx];
      const nextSibVal = Math.max(mins[sIdx], curSibVal - remainingDelta);
      const absorbed = curSibVal - nextSibVal;
      nextDims[sIdx] = nextSibVal;
      remainingDelta -= absorbed;
    }

    const newChildren = root.children.map((c, i) => {
      const nextVal = nextDims[i];
      const prevVal = (axis === 'w' ? c.w : c.h) || 1;
      const scaled = rescaleTree(
        c,
        axis === 'w' ? nextVal / prevVal : 1,
        axis === 'h' ? nextVal / prevVal : 1
      );
      return { ...scaled, [axis]: nextVal };
    });

    return {
      ...root,
      children: newChildren,
      sashMullions: root.sashMullions
        ? {
            ...root.sashMullions,
            positions: newChildren.map((c) => (axis === 'w' ? c.w : c.h)),
          }
        : undefined,
    };
  }

  // Không tìm thấy ở cấp này, đệ quy xuống sâu hơn
  return { ...root, children: root.children.map((c) => resizeDirectCellInParent(c, cellId, newValue, axis)) };
};

/**
 * Tổng quát: resize 1 cell bất kỳ trong cây, bù lại cho sibling kế tiếp
 */
export const resizeCellInParent = (
  root: SceneCellNode,
  cellId: string,
  newValue: number,
  axis: 'w' | 'h'
): SceneCellNode => {
  const effectiveCellId = resolveAxisResizableCellId(root, cellId, axis);
  return resizeDirectCellInParent(root, effectiveCellId, newValue, axis);
};

/**
 * Kiểm tra một ô có nằm bên trong một cánh cửa hay không (ô kính/pano con của cánh hoặc cụm đố cánh)
 */
export const isInsideSash = (root: SceneCellNode, targetId: string): boolean => {
  const findAncestors = (curr: SceneCellNode, path: SceneCellNode[]): SceneCellNode[] | null => {
    if (curr.id === targetId) return path;
    if (curr.children) {
      for (const child of curr.children) {
        const res = findAncestors(child, [...path, curr]);
        if (res) return res;
      }
    }
    return null;
  };

  const ancestors = findAncestors(root, []);
  if (!ancestors || ancestors.length === 0) return false;

  return ancestors.some(
    (a) =>
      a.splitType === 'sash_mullion' ||
      a.splitType === 'sash_pair' ||
      (Boolean(a.sashType) && a.sashType !== 'fixed')
  );
};

/**
 * Nhận diện nút cụm cánh lùa chồng đè (Sliding cluster) — SSOT dùng chung giữa CAD traverser & reference engine
 */
export function isSlidingClusterNode(node: SceneCellNode): boolean {
  if (node.splitType !== 'sash_pair') return false;
  return Boolean(
    node.sashLayout?.includes('lua') ||
      node.sashLayout?.includes('sliding') ||
      node.sashType?.includes('lua') ||
      node.sashType?.includes('sliding') ||
      node.children?.some(
        (c) =>
          c.sashType?.includes('lua') ||
          c.sashType === 'sliding' ||
          Boolean(c.sashArrow?.includes('lua')) ||
          c.sashZIndex !== undefined
      )
  );
}

/**
 * Kiểm tra giữa hai ô con liền kề c1, c2 của parentNode có thanh đố khung tĩnh hay không
 */
export function hasFrameMullionBetween(
  parentNode: SceneCellNode,
  c1: SceneCellNode,
  c2: SceneCellNode
): boolean {
  if (
    parentNode.splitType === 'coupling' ||
    parentNode.splitType === 'sash_mullion' ||
    parentNode.splitType === 'sash_pair' ||
    parentNode.sashType === 'swing_double' ||
    isSlidingClusterNode(parentNode)
  ) {
    return false;
  }
  if (
    parentNode.splitDirection === 'vertical' &&
    c1.sashType === 'swing_left' &&
    c2.sashType === 'swing_right'
  ) {
    return false;
  }
  return true;
}

/**
 * Chuẩn hóa mảng độ rộng/cao các khoang đố cánh phẳng (`node.sashMullions`) về đúng tổng kích thước cánh
 */
export function resolveFlatSashMullionPositions(node: SceneCellNode): number[] {
  const count = node.sashMullions?.count ?? 1;
  const isVert = (node.sashMullions?.direction || 'vertical') === 'vertical';
  const rawSpan = isVert ? node.w : node.h;
  const totalSpan = Math.max(1, Number.isFinite(rawSpan) && rawSpan > 0 ? rawSpan : 1);

  if (count <= 1) {
    return [totalSpan];
  }

  const roundClean = (val: number): number => {
    const r = Math.round(val * 10) / 10;
    return Math.abs(r) < 1e-9 ? 0 : r;
  };
  const roundRemainder = (val: number): number => {
    const r = Math.round(val * 1000) / 1000;
    return Math.abs(r) < 1e-9 ? 0 : r;
  };

  const positions = node.sashMullions?.positions;
  const isValidPositions = Boolean(
    positions &&
      positions.length === count &&
      positions.every((p) => Number.isFinite(p) && p > 0)
  );

  if (isValidPositions && positions) {
    const sum = positions.reduce((acc, p) => acc + p, 0);
    if (Math.abs(sum - totalSpan) < 1e-6) {
      return [...positions];
    }
    let acc = 0;
    return positions.map((p, idx) => {
      if (idx === count - 1) {
        return Math.max(0.01, roundRemainder(totalSpan - acc));
      }
      const scaled = (totalSpan * p) / sum;
      const maxSafe = Math.max(0.01, totalSpan - acc - (count - 1 - idx) * 0.1);
      const val = totalSpan >= count ? Math.max(0.1, Math.min(maxSafe, roundClean(scaled))) : scaled;
      acc += val;
      return val;
    });
  }

  let acc = 0;
  return Array.from({ length: count }, (_, idx) => {
    if (idx === count - 1) {
      return Math.max(0.01, roundRemainder(totalSpan - acc));
    }
    const equalPart = totalSpan / count;
    const maxSafe = Math.max(0.01, totalSpan - acc - (count - 1 - idx) * 0.1);
    const val = totalSpan >= count ? Math.max(0.1, Math.min(maxSafe, roundClean(equalPart))) : equalPart;
    acc += val;
    return val;
  });
}
