import type { SceneCellNode } from '../studio-types';
import { isFootGapCell, resizeCellInParent } from './door-tree-utils';

/** 'vertical' = đố dọc (đo theo chiều rộng, toạ độ x); 'horizontal' = đố ngang (đo theo chiều cao, toạ độ y) */
export type MullionAxis = 'vertical' | 'horizontal';

/** Một ranh đố: nằm giữa ô con `childIndex` và ô con kế tiếp của ô cha `parentId` */
export interface MullionBoundary {
  parentId: string;
  childIndex: number;
  /** Ô con đứng trước ranh (bên trái / phía trên) */
  leadChildId: string;
  /** Toạ độ tuyệt đối (x với đố dọc, y với đố ngang) tính từ mép trên-trái ô gốc */
  pos: number;
}

export interface AlignedMoveResult {
  root: SceneCellNode;
  moved: number;
  blocked: number;
}

const ALIGN_TOLERANCE_MM = 2;
const MOVED_EPSILON_MM = 0.5;

const keyOf = (b: Pick<MullionBoundary, 'parentId' | 'childIndex'>) => `${b.parentId}:${b.childIndex}`;
const sizeKey = (axis: MullionAxis) => (axis === 'vertical' ? 'w' : 'h');

/** Gom ranh đố cấp khung theo trục; bỏ qua đố cánh (`sash_mullion`) */
export const collectMullionBoundaries = (root: SceneCellNode, axis: MullionAxis): MullionBoundary[] => {
  const result: MullionBoundary[] = [];
  const size = sizeKey(axis);
  const walk = (node: SceneCellNode, x0: number, y0: number) => {
    const children = node.children ?? [];
    let offset = 0;
    children.forEach((child, idx) => {
      const isVert = node.splitDirection === 'vertical';
      const isHoriz = node.splitDirection === 'horizontal';
      const childX0 = isVert ? x0 + offset : x0;
      const childY0 = isHoriz ? y0 + offset : y0;
      if (node.splitDirection === axis) {
        offset += child[size];
        const next = children[idx + 1];
        // Ô hở chân giữ kích thước tuyệt đối: không coi là đố để kéo theo
        const isFootGapEdge = axis === 'horizontal' && (isFootGapCell(child) || (next && isFootGapCell(next)));
        if (node.splitType !== 'sash_mullion' && next && !isFootGapEdge) {
          result.push({
            parentId: node.id,
            childIndex: idx,
            leadChildId: child.id,
            pos: (axis === 'vertical' ? x0 : y0) + offset,
          });
        }
      } else if (isVert || isHoriz) {
        offset += child[isVert ? 'w' : 'h'];
      }
      if (node.splitType !== 'sash_mullion') walk(child, childX0, childY0);
    });
  };
  walk(root, 0, 0);
  return result;
};

/**
 * Sau khi 1 ranh đố dịch (beforeRoot -> afterRoot), dịch theo các ranh cùng trục ở ô cha KHÁC
 * đang thẳng hàng với vị trí cũ (±tolerance) về đúng vị trí mới.
 */
export const applyAlignedMullionMove = (
  beforeRoot: SceneCellNode,
  afterRoot: SceneCellNode,
  axis: MullionAxis,
  tolerance: number = ALIGN_TOLERANCE_MM
): AlignedMoveResult => {
  const size = sizeKey(axis);
  const before = collectMullionBoundaries(beforeRoot, axis);
  const afterMap = new Map(collectMullionBoundaries(afterRoot, axis).map((b) => [keyOf(b), b.pos]));
  const movedKeys = new Set(
    before.filter((b) => Math.abs((afterMap.get(keyOf(b)) ?? b.pos) - b.pos) > MOVED_EPSILON_MM).map(keyOf)
  );

  let root = afterRoot;
  let moved = 0;
  let blocked = 0;
  const handled = new Set<string>(movedKeys);

  before
    .filter((b) => movedKeys.has(keyOf(b)))
    .forEach((source) => {
      const newPos = afterMap.get(keyOf(source)) ?? source.pos;
      before.forEach((target) => {
        const key = keyOf(target);
        if (handled.has(key) || target.parentId === source.parentId) return;
        if (Math.abs(target.pos - source.pos) > tolerance) return;
        handled.add(key);

        const current = collectMullionBoundaries(root, axis).find((b) => keyOf(b) === key);
        if (!current) return;
        const leadChild = findChild(root, current.parentId, current.childIndex);
        if (!leadChild) return;
        const leadStart = current.pos - leadChild[size];
        const next = resizeCellInParent(root, current.leadChildId, newPos - leadStart, size);
        const nextPos = collectMullionBoundaries(next, axis).find((b) => keyOf(b) === key)?.pos;
        if (nextPos !== undefined && Math.abs(nextPos - newPos) <= MOVED_EPSILON_MM) {
          root = next;
          moved += 1;
        } else {
          blocked += 1;
        }
      });
    });

  return { root, moved, blocked };
};

function findChild(root: SceneCellNode, parentId: string, index: number): SceneCellNode | null {
  if (root.id === parentId) return root.children?.[index] ?? null;
  for (const child of root.children ?? []) {
    const found = findChild(child, parentId, index);
    if (found) return found;
  }
  return null;
}
