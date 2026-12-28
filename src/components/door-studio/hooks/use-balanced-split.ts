import { useEffect, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import toast from 'react-hot-toast';
import { calculateDoor } from '@/actions';
import type { DoorCalculateRequest } from '@/types/door';
import type { FrameShape, SceneCellNode } from '../studio-types';
import {
  createSplitChildren,
  findNode,
  isInsideSash,
  pickGlassConfig,
  rescaleTree,
  updateNode,
} from '../utils/door-tree-utils';
import {
  BALANCE_FAILURE_MESSAGE,
  buildGlassOffsets,
  MIN_BALANCED_CLUSTER_GLASS_MM,
  MIN_BALANCED_GLASS_MM,
  solveBalancedSpans,
  type BalanceFailureReason,
} from '../utils/glass-balance-utils';

type Direction = 'vertical' | 'horizontal';
type BalancedSplitType = 'mullion' | 'coupling' | 'sash_mullion';

interface UseBalancedSplitParams {
  isOpen: boolean;
  sketchMode: boolean;
  rootCell: SceneCellNode;
  frameShape: FrameShape;
  /** Cùng nguồn với tính BOM realtime; nhận cây tạm để dò độ trừ */
  buildCalculatePayload: (rootOverride?: SceneCellNode, options?: { glassProbe?: boolean }) => DoorCalculateRequest;
  pushState: (root: SceneCellNode) => void;
  blockOnCell: (cellId: string) => boolean;
  selectedCellId: string | null;
  setSelectedCellId: (id: string | null) => void;
  /** Cờ khóa sửa cây / hoàn tác khi đang tính; state hook giữ để chặn từ đầu nguồn */
  balancingRef: MutableRefObject<boolean>;
  setIsBalancing: Dispatch<SetStateAction<boolean>>;
}

interface Resolved {
  spans?: number[];
  reason?: BalanceFailureReason;
}

const dimOf = (node: SceneCellNode, direction: Direction): number => (direction === 'vertical' ? node.w : node.h);

/**
 * Chia đố cân bằng kính nhìn thấy: dựng cây chia đều tạm -> dò calculate -> giải nhịp -> đặt cây một lần.
 * Kéo tay (handleSaveMullion, resizeCellInParent) không đi qua đây.
 */
export function useBalancedSplit({
  isOpen,
  sketchMode,
  rootCell,
  frameShape,
  buildCalculatePayload,
  pushState,
  blockOnCell,
  selectedCellId,
  setSelectedCellId,
  balancingRef,
  setIsBalancing,
}: UseBalancedSplitParams) {
  const rootCellRef = useRef<SceneCellNode>(rootCell);
  const isOpenRef = useRef<boolean>(isOpen);
  useEffect(() => {
    rootCellRef.current = rootCell;
    isOpenRef.current = isOpen;
  }, [rootCell, isOpen]);

  /** Dò calculate trên cây tạm rồi giải nhịp cho các ô con của `targetId`; không có kết quả thì caller chia đều */
  const resolveSpans = async (tmpRoot: SceneCellNode, targetId: string, direction: Direction): Promise<Resolved> => {
    const tmpTarget = findNode(tmpRoot, targetId);
    const kids = tmpTarget?.children;
    if (!kids || kids.length === 0) return {};
    // Vòm: chỉ cân đố dọc; đố ngang (ô đỉnh vòm) giữ chia đều
    if (sketchMode || (frameShape !== 'rect' && direction === 'horizontal')) return {};

    let cells;
    try {
      const payload = buildCalculatePayload(tmpRoot, { glassProbe: true });
      // Dò độ trừ như cửa chữ nhật: ở cửa vòm `glassW` là hình bao đã bị cung cắt, không suy ra được độ trừ ngang.
      cells = (await calculateDoor({ ...payload, systemConfig: { ...payload.systemConfig, frameShape: 'rect' } })).cells;
    } catch {
      return { reason: 'probe_failed' };
    }
    const off = buildGlassOffsets(kids, cells ?? [], direction);
    if (!off) return { reason: 'no_glass' };
    if (off.clamped) return { reason: 'clamped' };

    const total = off.indices.reduce((acc, i) => acc + dimOf(kids[i], direction), 0);
    const sol = solveBalancedSpans(total, off.es, off.indices.length, {
      minGlass: off.hasCluster ? MIN_BALANCED_CLUSTER_GLASS_MM : MIN_BALANCED_GLASS_MM,
    });
    if (!sol.ok) return { reason: sol.reason };

    const spans = kids.map((k) => dimOf(k, direction));
    off.indices.forEach((childIdx, k) => {
      spans[childIdx] = sol.spans[k];
    });
    return { spans };
  };

  /**
   * Khóa -> chạy task -> mở khóa. `isStale()` cho biết cây/modal đã đổi trong lúc chờ calculate.
   * Task phải gọi `release()` ngay trước pushState (pushState bị chặn khi còn khóa).
   */
  const runLocked = async (
    task: (ctx: { isStale: () => boolean; release: () => void }) => Promise<void>
  ): Promise<void> => {
    if (balancingRef.current) return;
    const snapshot = rootCell;
    const release = () => {
      balancingRef.current = false;
    };
    balancingRef.current = true;
    setIsBalancing(true);
    try {
      await task({ isStale: () => rootCellRef.current !== snapshot || !isOpenRef.current, release });
    } finally {
      balancingRef.current = false;
      setIsBalancing(false);
    }
  };

  const notifyFallback = (reason?: BalanceFailureReason) => {
    if (reason) toast(`Đã chia đều theo kích thước ô vì ${BALANCE_FAILURE_MESSAGE[reason]}`);
  };

  const splitTarget = async (
    target: SceneCellNode,
    direction: Direction,
    count: number,
    splitType: BalancedSplitType
  ): Promise<void> => {
    await runLocked(async ({ isStale, release }) => {
      const build = (spans?: number[]) => {
        const children = createSplitChildren(
          target.id,
          target.w,
          target.h,
          count,
          direction,
          'fixed',
          pickGlassConfig(target),
          spans
        ).map((child) => (splitType === 'sash_mullion' ? { ...child, paneType: target.paneType || 'glass' } : child));
        return updateNode(rootCell, target.id, {
          splitDirection: direction,
          splitType,
          children,
          // Tách lại thì bỏ thanh nối riêng của lần tách trước
          coupling: undefined,
          ...(splitType === 'sash_mullion'
            ? { sashMullions: { count, direction, positions: children.map((c) => dimOf(c, direction)) } }
            : {}),
        });
      };

      const equalRoot = build();
      const { spans, reason } = await resolveSpans(equalRoot, target.id, direction);
      if (isStale()) {
        toast.error('Bản vẽ đã thay đổi trong lúc tính, đã hủy thao tác chia');
        return;
      }
      if (!spans) notifyFallback(reason);
      const nextRoot = spans ? build(spans) : equalRoot;
      release();
      pushState(nextRoot);
      const first = findNode(nextRoot, target.id)?.children?.[0];
      if (first) setSelectedCellId(first.id);
      if (splitType === 'sash_mullion') toast.success(`Đã chia đố cánh thành ${count} ô`);
    });
  };

  const handleSplitMullion = (count: number, direction: Direction) => {
    const countClamped = Math.max(2, Math.min(20, count));
    const target = (selectedCellId ? findNode(rootCell, selectedCellId) : null) || rootCell;
    if (blockOnCell(target.id)) return Promise.resolve();
    return splitTarget(target, direction, countClamped, 'mullion');
  };

  const handleCoupleFrame = (direction: Direction) => {
    const target = (selectedCellId ? findNode(rootCell, selectedCellId) : null) || rootCell;
    if (blockOnCell(target.id)) return Promise.resolve();
    return splitTarget(target, direction, 2, 'coupling');
  };

  const handleSplitSashMullion = (count: number, direction: Direction) => {
    if (!selectedCellId) {
      toast.error('Vui lòng chọn một cánh cửa trên bản vẽ để chia đố cánh');
      return Promise.resolve();
    }
    const target = findNode(rootCell, selectedCellId);
    if (!target || blockOnCell(target.id)) return Promise.resolve();
    // Chỉ chặn ô fix của khung bao ngoài (không nằm trong cánh cửa)
    if (target.sashType === 'fixed' && !isInsideSash(rootCell, target.id)) {
      toast.error('Ô đang chọn là Vách kính cố định của khung bao. Vui lòng sử dụng "Chia đố khung" ở tab Kiểu khung.');
      return Promise.resolve();
    }
    return splitTarget(target, direction, Math.max(2, Math.min(20, count)), 'sash_mullion');
  };

  /** "Chia đều lại" cho đố đã có: giữ nguyên cây con từng ô, chỉ đổi nhịp theo kết quả cân bằng kính */
  const handleRebalanceSplit = async (): Promise<void> => {
    const target = selectedCellId ? findNode(rootCell, selectedCellId) : null;
    const direction = target?.splitDirection;
    if (!target || !direction || !target.children || target.children.length < 2) {
      toast.error('Chọn ô đã được chia đố để chia đều lại');
      return;
    }
    await runLocked(async ({ isStale, release }) => {
      const { spans, reason } = await resolveSpans(rootCell, target.id, direction);
      if (isStale()) {
        toast.error('Bản vẽ đã thay đổi trong lúc tính, đã hủy thao tác chia đều lại');
        return;
      }
      if (!spans) {
        toast.error(`Không chia đều lại được${reason ? `: ${BALANCE_FAILURE_MESSAGE[reason]}` : ''}`);
        return;
      }
      const children = (target.children ?? []).map((child, i) =>
        direction === 'vertical'
          ? rescaleTree(child, spans[i] / (child.w || 1), 1)
          : rescaleTree(child, 1, spans[i] / (child.h || 1))
      );
      release();
      pushState(
        updateNode(rootCell, target.id, {
          children,
          ...(target.sashMullions
            ? { sashMullions: { ...target.sashMullions, positions: children.map((c) => dimOf(c, direction)) } }
            : {}),
        })
      );
      toast.success('Đã chia đều lại kính các ô');
    });
  };

  return { handleSplitMullion, handleCoupleFrame, handleSplitSashMullion, handleRebalanceSplit };
}
