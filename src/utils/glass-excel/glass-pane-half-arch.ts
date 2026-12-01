import { GLASS_PANE_SHAPE_LABEL_MAP } from '@/config/warehouse';
import type { GlassPaneArchFields, GlassPaneShape } from '@/types';

/**
 * Hình học kính nửa vòm (một cánh của cửa vòm 2 cánh mở quay), đơn vị mm, trục y hướng lên,
 * gốc ở góc trái-đáy của hình chữ nhật bao. Cánh phải đã được lật gương theo trục dọc.
 */
export interface HalfArchGeometry {
  isRight: boolean;
  widthMm: number;
  boxHeightMm: number;
  outerMm: number;
  innerMm: number;
  radiusMm: number;
  centerX: number;
  centerY: number;
  leftTopX: number;
  leftTopY: number;
  rightTopX: number;
  rightTopY: number;
  /** Góc (rad, trục y hướng lên) tại đỉnh cạnh phải và đỉnh cạnh trái. */
  angleAtRight: number;
  angleAtLeft: number;
  /** true nếu đi từ đỉnh phải sang đỉnh trái thì góc giảm dần. */
  decreasing: boolean;
}

interface BoxRect { x: number; y: number; w: number; h: number }

export function isHalfArchShape(shape?: GlassPaneShape | null): shape is 'arch_half_left' | 'arch_half_right' {
  return shape === 'arch_half_left' || shape === 'arch_half_right';
}

function positiveOrNull(value?: number | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function finiteOrNull(value?: number | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function normalizeDelta(angle: number): number {
  let delta = angle;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta <= -Math.PI) delta += 2 * Math.PI;
  return delta;
}

/** Trả về null khi không phải nửa vòm hoặc thiếu số liệu: nơi gọi giữ cách vẽ cũ. */
export function resolveHalfArchGeometry(
  widthMm: number,
  heightMm: number,
  fields?: GlassPaneArchFields | null,
): HalfArchGeometry | null {
  if (!fields || !isHalfArchShape(fields.paneShape)) return null;
  const radius = positiveOrNull(fields.archRadiusMm);
  const outer = positiveOrNull(fields.edgeOuterMm);
  const inner = positiveOrNull(fields.edgeInnerMm) ?? positiveOrNull(heightMm);
  const offset = finiteOrNull(fields.archCenterOffsetMm);
  const centerHeight = finiteOrNull(fields.archCenterHeightMm);
  if (!radius || !outer || !inner || offset === null || centerHeight === null || widthMm <= 0) return null;

  const isRight = fields.paneShape === 'arch_half_right';
  const mirror = (x: number): number => (isRight ? widthMm - x : x);
  const outerTopX = mirror(0);
  const innerTopX = mirror(widthMm);
  const centerX = mirror(widthMm + offset);
  const [leftTopX, leftTopY, rightTopX, rightTopY] = isRight
    ? [innerTopX, inner, outerTopX, outer]
    : [outerTopX, outer, innerTopX, inner];
  const angleAtRight = Math.atan2(rightTopY - centerHeight, rightTopX - centerX);
  const angleAtLeft = Math.atan2(leftTopY - centerHeight, leftTopX - centerX);
  return {
    isRight,
    widthMm,
    boxHeightMm: Math.max(heightMm, inner, outer),
    outerMm: outer,
    innerMm: inner,
    radiusMm: radius,
    centerX,
    centerY: centerHeight,
    leftTopX,
    leftTopY,
    rightTopX,
    rightTopY,
    angleAtRight,
    angleAtLeft,
    decreasing: normalizeDelta(angleAtLeft - angleAtRight) < 0,
  };
}

/** Đưa góc về [0, 360) độ để ghi cung DXF (luôn đi ngược chiều kim đồng hồ). */
export function halfArchDxfAngles(geo: HalfArchGeometry): { startDeg: number; endDeg: number } {
  const [from, to] = geo.decreasing ? [geo.angleAtLeft, geo.angleAtRight] : [geo.angleAtRight, geo.angleAtLeft];
  const toDeg = (rad: number): number => (((rad * 180) / Math.PI) % 360 + 360) % 360;
  return { startDeg: toDeg(from), endDeg: toDeg(to) };
}

/** Vẽ viền nửa vòm (đáy -> cạnh phải -> cung -> cạnh trái). Trả về tọa độ y (px) của đường cạnh ngoài. */
export function traceHalfArchOutline(ctx: CanvasRenderingContext2D, box: BoxRect, geo: HalfArchGeometry): number {
  const sx = box.w / geo.widthMm;
  const sy = box.h / geo.boxHeightMm;
  const px = (x: number): number => box.x + x * sx;
  const py = (y: number): number => box.y + box.h - y * sy;

  ctx.beginPath();
  ctx.moveTo(px(0), py(0));
  ctx.lineTo(px(geo.widthMm), py(0));
  ctx.lineTo(px(geo.rightTopX), py(geo.rightTopY));
  ctx.save();
  ctx.translate(px(geo.centerX), py(geo.centerY));
  ctx.scale(sx, -sy);
  ctx.arc(0, 0, geo.radiusMm, geo.angleAtRight, geo.angleAtLeft, geo.decreasing);
  ctx.restore();
  ctx.closePath();
  return py(geo.outerMm);
}

export function formatHalfArchTitle(geo: HalfArchGeometry): string {
  return GLASS_PANE_SHAPE_LABEL_MAP[geo.isRight ? 'arch_half_right' : 'arch_half_left'];
}

export function formatHalfArchEdges(geo: HalfArchGeometry): string {
  return `H_ngoài:${Math.round(geo.outerMm)} | H_trong:${Math.round(geo.innerMm)}`;
}

/** Chú thích ngắn cho bảng kết quả; null khi không phải nửa vòm. */
export function formatHalfArchCaption(widthMm: number, heightMm: number, fields?: GlassPaneArchFields | null): string | null {
  const geo = resolveHalfArchGeometry(widthMm, heightMm, fields);
  if (!geo) return null;
  return `${formatHalfArchTitle(geo).toLowerCase()} · R=${Math.round(geo.radiusMm)} · cạnh ngoài ${Math.round(geo.outerMm)} / cạnh trong ${Math.round(geo.innerMm)}`;
}
