/**
 * Viền cửa cong/vòm trên bản vẽ 2D: hình học tính bằng mm (`arch-contour`) rồi quy sang px của SVG.
 * Mọi vùng trả về đã ở hệ px: "viền cửa lùi d" ∩ "hộp chi tiết".
 */
import type { FrameShape, SceneCellNode } from '../studio-types';
import type { LeafGeometry } from './cad-leaf-geometry';
import {
  ArchSpec,
  buildContourRegion,
  ContourBox,
  contourTopAt,
  ContourRegion,
  isCutByContour,
  Point2,
  resolveArchSpec,
} from './arch-contour';

export interface CadContour {
  spec: ArchSpec;
  /** Hộp phủ bì cửa (px) */
  box: ContourBox;
  /** Chiều cao chân thẳng và phần vòm (px) */
  legPx: number;
  region: (d: number, clip: ContourBox) => ContourRegion | null;
  /** Hộp chi tiết có bị cung cắt không */
  isCut: (d: number, clip: ContourBox) => boolean;
  /** Tung độ cạnh trên của viền lùi d tại x; NaN nếu ngoài viền */
  topAt: (d: number, x: number) => number;
}

export const createCadContour = (
  shape: FrameShape,
  box: ContourBox,
  doorMm: { w: number; h: number },
  radiusMm?: number
): CadContour => {
  // Bán kính bo góc bị chặn theo đơn vị của hộp, nên dáng bo góc giữ nguyên hệ px như trước
  const isPixelShape = shape.startsWith('round_');
  const sx = isPixelShape ? 1 : box.w / Math.max(1, doorMm.w);
  const sy = isPixelShape ? 1 : box.h / Math.max(1, doorMm.h);
  const spec = resolveArchSpec(
    shape,
    { x: 0, y: 0, w: box.w / sx, h: box.h / sy },
    radiusMm && isPixelShape ? radiusMm * (box.w / Math.max(1, doorMm.w)) : radiusMm
  );
  const toMm = (clip: ContourBox): ContourBox => ({
    x: (clip.x - box.x) / sx,
    y: (clip.y - box.y) / sy,
    w: clip.w / sx,
    h: clip.h / sy,
  });

  return {
    spec,
    box,
    legPx: spec.legH * sy,
    region: (d, clip) => {
      const region = buildContourRegion(spec, d / sy, toMm(clip));
      return region?.map((col) => ({ x: box.x + col.x * sx, t: box.y + col.t * sy, b: box.y + col.b * sy })) ?? null;
    },
    isCut: (d, clip) => isCutByContour(spec, d / sy, toMm(clip)),
    topAt: (d, x) => box.y + contourTopAt(spec, d / sy, (x - box.x) / sx) * sy,
  };
};

export const insetRect = (box: ContourBox, left: number, top = left, right = left, bottom = top): ContourBox => ({
  x: box.x + left,
  y: box.y + top,
  w: box.w - left - right,
  h: box.h - top - bottom,
});

const fmt = (p: Point2): string => `${Math.round(p[0] * 1000) / 1000} ${Math.round(p[1] * 1000) / 1000}`;

/** Đường hở đáy: từ góc dưới trái, chạy theo viền trên, xuống góc dưới phải */
export const regionOpenPath = (region: ContourRegion): string => {
  const first = region[0];
  const last = region[region.length - 1];
  const points: Point2[] = [[first.x, first.b], ...region.map((c): Point2 => [c.x, c.t]), [last.x, last.b]];
  return `M ${points.map(fmt).join(' L ')}`;
};

export const regionPath = (region: ContourRegion | null): string => {
  if (!region) return '';
  const inner = region.slice(1, -1).reverse();
  const bottom = inner.map((c) => ` L ${fmt([c.x, c.b])}`).join('');
  return `${regionOpenPath(region)}${bottom} Z`;
};

export const ringPath = (outer: ContourRegion | null, inner: ContourRegion | null): string =>
  `${regionPath(outer)} ${regionPath(inner)}`.trim();

/**
 * Đường mòi tại các góc vuông thật của vành (góc nằm trên viền cong không có mòi).
 * Góc đáy: viền ngoài chạm đáy hộp; góc trên: viền ngoài chạm đỉnh phẳng của hộp.
 */
export const ringCornerLines = (
  outer: ContourRegion,
  inner: ContourRegion,
  box: ContourBox,
  joint: string,
  sides: 'all' | 'bottom' = 'all'
): Array<[Point2, Point2]> => {
  const lines: Array<[Point2, Point2]> = [];
  for (const isLeft of [true, false]) {
    const o = isLeft ? outer[0] : outer[outer.length - 1];
    const oNext = isLeft ? outer[1] : outer[outer.length - 2];
    const i = isLeft ? inner[0] : inner[inner.length - 1];
    for (const isTop of sides === 'all' ? [true, false] : [false]) {
      const oy = isTop ? o.t : o.b;
      const iy = isTop ? i.t : i.b;
      const isSquare = isTop
        ? Math.abs(oy - box.y) < 0.5 && Math.abs(oNext.t - oy) < 0.01
        : Math.abs(oy - (box.y + box.h)) < 0.5;
      if (!isSquare || Math.abs(iy - oy) < 0.5 || Math.abs(i.x - o.x) < 0.5) continue;
      const vertCovers =
        joint === '90_vert' ||
        (joint === '45_top_90_bot' && !isTop) ||
        (joint === 'd_left' && !isLeft) ||
        (joint === 'd_right' && isLeft);
      const from: Point2 = joint === '90_horiz' ? [o.x, iy] : vertCovers ? [i.x, oy] : [o.x, oy];
      lines.push([from, [i.x, iy]]);
    }
  }
  return lines;
};

/** Đỉnh viền tại đố đứng cánh phía có tay nắm: tay nắm không được nằm cao hơn mức này */
export const resolveContourHandleMinY = (
  node: SceneCellNode,
  geometry: LeafGeometry,
  contour: CadContour,
  arcInset: number
): number | undefined => {
  const { sashBox, thickness, isDouble } = geometry;
  const isRightSide =
    ['swing_left', 'tilt_turn', 'le-trai-mo-ra', 'le-trai-mo-vao', 'gap-xep-le-trai', 'lua-trai'].includes(
      node.sashType
    ) ||
    Boolean(node.sashJoiner) ||
    node.handleType === 'd-trai';
  const x = isDouble
    ? sashBox.x + sashBox.w / 2
    : isRightSide
      ? sashBox.x + sashBox.w - thickness.right / 2
      : sashBox.x + thickness.left / 2;
  const top = contour.topAt(arcInset + geometry.reversalD, x);
  return Number.isFinite(top) ? top + 20 : undefined;
};
