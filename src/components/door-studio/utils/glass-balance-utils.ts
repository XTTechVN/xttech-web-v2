import type { GlassCellBOM } from '@/types/door';
import type { SceneCellNode } from '../studio-types';
import { isFootGapCell } from './door-tree-utils';

/** Kính nhỏ nhất BE còn giữ nguyên (BE kẹp max(50, ...)); dưới mức này kết quả không còn đúng công thức */
export const MIN_BALANCED_GLASS_MM = 50;
/** BE kẹp kính mỗi cánh trong cụm ở max(100, ...) */
export const MIN_BALANCED_CLUSTER_GLASS_MM = 100;
/** Dung sai kính giữa các ô sau cân bằng */
const GLASS_TOLERANCE_MM = 1;
const CLAMP_EPS = 0.05;

export interface SolveBalancedOptions {
  /** Kính nhỏ nhất cho phép (mặc định 50) */
  minGlass?: number;
  /** Nhịp ô nhỏ nhất cho phép (mặc định 100, cùng mức kẹp của kéo tay) */
  minSpan?: number;
}

export type SolveBalancedFailure = 'glass_too_small' | 'span_too_small' | 'invalid_input' | 'tolerance';

export type SolveBalancedResult =
  | { ok: true; spans: number[] }
  | { ok: false; reason: SolveBalancedFailure };

/**
 * Giải nhịp ô sao cho kính nhìn thấy bằng nhau.
 * S: tổng nhịp, es[i]: độ trừ (nhịp - kính) của phần tử i, N: số phần tử.
 * g = (S - Σe) / N; nhịp_i = round(g + e_i); phần dư làm tròn dồn về ô giữa trước.
 * Hàm thuần: trả `ok: false` kèm lý do thay vì ném lỗi để caller fallback chia đều.
 */
export const solveBalancedSpans = (
  S: number,
  es: number[],
  N: number,
  options: SolveBalancedOptions = {}
): SolveBalancedResult => {
  const minGlass = options.minGlass ?? MIN_BALANCED_GLASS_MM;
  const minSpan = options.minSpan ?? 100;
  if (N < 1 || es.length !== N || !Number.isFinite(S) || es.some((e) => !Number.isFinite(e))) {
    return { ok: false, reason: 'invalid_input' };
  }

  const sumE = es.reduce((acc, e) => acc + e, 0);
  const g = (S - sumE) / N;
  if (g < minGlass) return { ok: false, reason: 'glass_too_small' };

  // Làm tròn theo phần dư lớn nhất để lệch kính giữa các ô < 1mm; hòa thì ưu tiên ô giữa
  const ideals = es.map((e) => g + e);
  const spans = ideals.map((v) => Math.floor(v));
  let remaining = Math.round(S) - spans.reduce((acc, v) => acc + v, 0);
  const mid = (N - 1) / 2;
  const order = ideals
    .map((v, i) => ({ i, frac: v - Math.floor(v), dist: Math.abs(i - mid) }))
    .sort((a, b) => b.frac - a.frac || a.dist - b.dist || a.i - b.i);
  for (let k = 0; remaining > 0 && k < order.length; k += 1, remaining -= 1) {
    spans[order[k].i] += 1;
  }
  if (remaining !== 0) return { ok: false, reason: 'invalid_input' };

  if (spans.some((v) => v < minSpan)) return { ok: false, reason: 'span_too_small' };

  const glasses = spans.map((v, i) => v - es[i]);
  if (Math.max(...glasses) - Math.min(...glasses) > GLASS_TOLERANCE_MM + 1e-6) {
    return { ok: false, reason: 'tolerance' };
  }
  return { ok: true, spans };
};

export type BalanceFailureReason = SolveBalancedFailure | 'no_glass' | 'probe_failed' | 'clamped';

export const BALANCE_FAILURE_MESSAGE: Record<BalanceFailureReason, string> = {
  clamped: 'có ô kính đã bị kẹp ở mức tối thiểu',
  glass_too_small: 'kính mỗi ô sẽ nhỏ hơn 50mm',
  span_too_small: 'có ô quá nhỏ',
  invalid_input: 'dữ liệu ô không hợp lệ',
  tolerance: 'không cân được kính trong dung sai 1mm',
  no_glass: 'ô có cấu tạo kính phức tạp, không xác định được độ trừ',
  probe_failed: 'không tính được độ trừ từ máy chủ',
};

const collectIds = (node: SceneCellNode, acc: Set<string> = new Set()): Set<string> => {
  acc.add(node.id);
  node.children?.forEach((c) => collectIds(c, acc));
  return acc;
};

export interface BalanceOffsets {
  /** Chỉ số (trong mảng children) của các ô tham gia cân bằng, theo thứ tự */
  indices: number[];
  /** Độ trừ e_i tương ứng */
  es: number[];
  /** Có cụm cánh (cần ngưỡng kính 100) */
  hasCluster: boolean;
  /** Có ô kính đã chạm mức kẹp tối thiểu của BE: độ trừ suy ra không còn đáng tin */
  clamped: boolean;
}

/**
 * Dựng độ trừ e_i của từng ô con từ kết quả calculate.
 * Chỉ đọc dòng lớp kính chính (layerIndex 0, không phải lớp phụ). Ô hở chân bị loại.
 * Trả null khi có ô không xác định được e (không có kính, nhiều ô kính con không thuộc cụm, ...).
 */
export const buildGlassOffsets = (
  children: SceneCellNode[],
  glassCells: GlassCellBOM[],
  direction: 'vertical' | 'horizontal'
): BalanceOffsets | null => {
  const primary = glassCells.filter((c) => !c.isExtra && (c.layerIndex ?? 0) === 0 && c.cellId);
  const indices: number[] = [];
  const es: number[] = [];
  let hasCluster = false;
  let clamped = false;

  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (isFootGapCell(child)) continue;
    const ids = collectIds(child);
    const cells = primary.filter((c) => c.cellId !== null && ids.has(c.cellId));
    if (cells.length === 0) return null;

    const isVertical = direction === 'vertical';
    const cluster = isVertical
      ? cells.find((c) => c.clusterCount !== null && c.clusterSpanW !== null)
      : undefined;
    let e: number | null = null;
    if (cluster && cluster.clusterSpanW !== null && cluster.clusterCount !== null) {
      e = cluster.clusterSpanW - cluster.clusterCount * cluster.glassW;
      hasCluster = true;
      if (cluster.glassW <= MIN_BALANCED_CLUSTER_GLASS_MM + CLAMP_EPS) clamped = true;
    } else if (new Set(cells.map((c) => c.cellId)).size === 1) {
      const cell = cells[0];
      const span = isVertical ? cell.spanW : cell.spanH;
      if (span !== null) e = span - (isVertical ? cell.glassW : cell.glassH);
      if ((isVertical ? cell.glassW : cell.glassH) <= MIN_BALANCED_GLASS_MM + CLAMP_EPS) clamped = true;
    }
    if (e === null || !Number.isFinite(e)) return null;
    indices.push(i);
    es.push(e);
  }
  return indices.length > 0 ? { indices, es, hasCluster, clamped } : null;
};
