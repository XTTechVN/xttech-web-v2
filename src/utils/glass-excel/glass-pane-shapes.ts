import { computeArchMetrics } from '@/components/door-studio/cad-engine/cad-geometry';
import { ArchConfig, FrameShape } from '@/components/door-studio/studio-types';
import { GLASS_PANE_SHAPE_LABEL_MAP } from '@/config/warehouse';
import type { GlassPaneArchFields } from '@/types';
import {
  formatHalfArchEdges,
  formatHalfArchTitle,
  fullArchRadius,
  isTemplateCutShape,
  resolveHalfArchGeometry,
  traceHalfArchOutline,
} from './glass-pane-half-arch';

export interface BoxRect { x: number; y: number; w: number; h: number }
export interface ArchOverlayMeta { legMm: number; label: string; radiusMm: number; ySpringPx: number }

/** Kết quả vẽ đường viền tấm: số liệu vòm và nhãn hiển thị trên hình. */
export interface PaneShapeMeta {
  archMeta: ArchOverlayMeta | null;
  badge: string;
  subBadge: string;
}

function formatArchHeights(legMm: number, archMm: number): string {
  return `H_chân:${Math.round(legMm)} | H_vòm:${Math.round(archMm)}`;
}

function traceArchOutline(
  ctx: CanvasRenderingContext2D, box: BoxRect, wMm: number, hMm: number, shape: FrameShape, archConfig: ArchConfig | null,
  paneRadiusMm: number | null,
): ArchOverlayMeta {
  const m = computeArchMetrics(shape, wMm, hMm, 0, archConfig || undefined);
  const isPointed = !paneRadiusMm && (shape === 'arch_pointed' || shape === 'arch_pointed_leg');
  const halfW = wMm / 2;
  const rRaw = Math.max(halfW, paneRadiusMm ?? m.rOuter);
  const sagitta = rRaw - Math.sqrt(Math.max(0, rRaw * rRaw - halfW * halfW));
  const archMm = isPointed ? Math.max(1, Math.min(hMm, m.archH)) : (sagitta <= hMm ? sagitta : hMm);
  const legMm = Math.max(0, hMm - archMm);
  const archPx = Math.max(8, (archMm / Math.max(1, hMm)) * box.h);
  const ySpring = box.y + archPx;

  ctx.beginPath();
  ctx.moveTo(box.x, box.y + box.h);
  ctx.lineTo(box.x, ySpring);
  if (isPointed) {
    const rPx = box.w / 4 + (archPx * archPx) / Math.max(1, box.w);
    const dx = Math.max(0.01, rPx - box.w / 2);
    const theta = Math.atan2(archPx, dx);
    ctx.arc(box.x + box.w / 2 + dx, ySpring, rPx, Math.PI, Math.PI + theta, false);
    ctx.arc(box.x + box.w / 2 - dx, ySpring, rPx, -theta, 0, false);
    ctx.lineTo(box.x + box.w, box.y + box.h);
    ctx.closePath();
    return { legMm, label: formatArchHeights(legMm, archMm), radiusMm: Math.round(wMm / 4 + (archMm * archMm) / Math.max(1, wMm)), ySpringPx: ySpring };
  }
  const halfWPx = box.w / 2;
  const rPx = archPx / 2 + (halfWPx * halfWPx) / (2 * Math.max(1, archPx));
  const cy = box.y + rPx;
  ctx.arc(box.x + halfWPx, cy, rPx, Math.atan2(ySpring - cy, -halfWPx), Math.atan2(ySpring - cy, halfWPx), false);
  ctx.lineTo(box.x + box.w, box.y + box.h);
  ctx.closePath();
  return { legMm, label: formatArchHeights(legMm, archMm), radiusMm: Math.round(paneRadiusMm ?? (sagitta <= hMm ? rRaw : hMm / 2 + (wMm * wMm) / (8 * Math.max(1, hMm)))), ySpringPx: ySpring };
}

function traceRoundedShape(
  ctx: CanvasRenderingContext2D, box: BoxRect, wMm: number, hMm: number, shape: FrameShape, archConfig: ArchConfig | null,
): number {
  if (shape === 'quad_circle') {
    ctx.beginPath();
    ctx.moveTo(box.x, box.y + box.h);
    ctx.lineTo(box.x, box.y);
    ctx.quadraticCurveTo(box.x + box.w, box.y, box.x + box.w, box.y + box.h);
    ctx.closePath();
    return Math.round(Math.min(wMm, hMm));
  }
  const [minMm, minPx] = [Math.min(wMm, hMm), Math.min(box.w, box.h)];
  const rMm = Math.min(minMm * 0.45, archConfig?.radiusMm || Math.round(minMm * 0.2));
  const rPx = Math.min(minPx * 0.42, Math.max(8, (rMm / Math.max(1, minMm)) * minPx));
  const [rTL, rTR] = [shape === 'round_top_right' ? 0 : rPx, shape === 'round_top_left' ? 0 : rPx];
  const rBottom = shape === 'round_4_corner' ? rPx : 0;

  ctx.beginPath();
  ctx.moveTo(box.x + rTL, box.y);
  ctx.lineTo(box.x + box.w - rTR, box.y);
  if (rTR > 0) ctx.quadraticCurveTo(box.x + box.w, box.y, box.x + box.w, box.y + rTR);
  ctx.lineTo(box.x + box.w, box.y + box.h - rBottom);
  if (rBottom > 0) ctx.quadraticCurveTo(box.x + box.w, box.y + box.h, box.x + box.w - rBottom, box.y + box.h);
  ctx.lineTo(box.x + rBottom, box.y + box.h);
  if (rBottom > 0) ctx.quadraticCurveTo(box.x, box.y + box.h, box.x, box.y + box.h - rBottom);
  ctx.lineTo(box.x, box.y + rTL);
  if (rTL > 0) ctx.quadraticCurveTo(box.x, box.y, box.x + rTL, box.y);
  ctx.closePath();
  return Math.round(rMm);
}

/**
 * Vạch đường viền tấm kính (path hiện hành của ctx, chưa tô/vẽ nét) theo hình dạng tấm.
 * Hàm thuần theo tham số: gọi lại nhiều lần cho cùng một tấm luôn ra cùng path và cùng số liệu.
 */
export function tracePaneShape(
  ctx: CanvasRenderingContext2D, box: BoxRect, safeW: number, safeH: number,
  frameShape: FrameShape, archConfig: ArchConfig | null, archFields?: GlassPaneArchFields | null,
): PaneShapeMeta {
  // Cắt theo dưỡng xét trước frameShape: chỉ vẽ hình bao, không suy ra đường cắt.
  if (isTemplateCutShape(archFields?.paneShape)) {
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.closePath();
    return { archMeta: null, badge: GLASS_PANE_SHAPE_LABEL_MAP.arch_template.toLocaleUpperCase('vi-VN'), subBadge: 'Hình bao' };
  }
  const halfArch = resolveHalfArchGeometry(safeW, safeH, archFields);
  if (halfArch) {
    const ySpringPx = traceHalfArchOutline(ctx, box, halfArch);
    const radiusMm = Math.round(halfArch.radiusMm);
    return {
      archMeta: { legMm: halfArch.outerMm, label: '', radiusMm, ySpringPx },
      badge: `${formatHalfArchTitle(halfArch)} · R=${radiusMm} mm`,
      subBadge: formatHalfArchEdges(halfArch),
    };
  }
  const paneRadiusMm = fullArchRadius(archFields);
  if (!paneRadiusMm && (frameShape === 'circle' || frameShape === 'ellipse')) {
    ctx.beginPath();
    ctx.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return { archMeta: null, badge: frameShape === 'circle' ? `Ø=${Math.round(Math.min(safeW, safeH))} mm` : '', subBadge: '' };
  }
  if (paneRadiusMm || frameShape.startsWith('arch_') || frameShape === 'round_top_open') {
    const archMeta = traceArchOutline(ctx, box, safeW, safeH, frameShape, archConfig, paneRadiusMm);
    return { archMeta, badge: `R=${archMeta.radiusMm} mm`, subBadge: '' };
  }
  if (frameShape.startsWith('round_') || frameShape === 'quad_circle') {
    return { archMeta: null, badge: `R=${traceRoundedShape(ctx, box, safeW, safeH, frameShape, archConfig)} mm`, subBadge: '' };
  }
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.closePath();
  return { archMeta: null, badge: '', subBadge: '' };
}
