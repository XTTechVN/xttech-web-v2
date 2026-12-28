/**
 * Dựng 3D các chi tiết cửa cong/vòm: vành khung, cánh, nẹp, gioăng, vật liệu ô và tường,
 * đều cắt theo "viền cửa lùi d" ∩ "hộp chi tiết" (mm, trục Y hướng xuống).
 */
import {
  ArchSpec,
  buildContourRegion,
  chordAtY,
  clipSegmentToConvex,
  ContourBox,
  contourTopAt,
  ContourRegion,
  ContourStrip,
  isCutByContour,
  Point2,
  regionToPolygon,
  ringToConvexStrips,
} from '../cad-engine/arch-contour';
import { PaneType, SceneCellNode } from '../studio-types';
import { addGlassEffectDetails3D, resolveGlassEffectAppearance } from './door-3d-glass-effects';
import { darkenColor, Door3DMeshCollector, hexToRgb01, LineClip, MaterialId, Vec3 } from './door-3d-math';

type To3D = (xMm: number, yMm: number) => [number, number];

const GASKET_MM = 3.5;
const GASKET_COLOR: Vec3 = [0.12, 0.14, 0.16];
/** Phải khớp tường cửa chữ nhật trong scene builder */
const WALL_SIDE_MM = 382;
const WALL_TOP_MM = 182;
/** Đoạn chân thẳng tối thiểu để đặt bản lề trên đó */
const HINGE_MIN_LEG_MM = 300;

interface EdgeInsets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface BarMaterial {
  color: Vec3;
  matId: MaterialId;
  edgeColor?: Vec3;
  edgeAlpha?: number;
}

export interface ArchScene {
  collector: Door3DMeshCollector;
  to3D: To3D;
  spec: ArchSpec;
}

export const insetBox = (box: ContourBox, edges: EdgeInsets): ContourBox => ({
  x: box.x + edges.left,
  y: box.y + edges.top,
  w: box.w - edges.left - edges.right,
  h: box.h - edges.top - edges.bottom,
});

export const uniformInsets = (value: number, bottom = value): EdgeInsets => ({
  left: value,
  top: value,
  right: value,
  bottom,
});

/** Vùng chi tiết = viền cửa lùi d ∩ hộp chi tiết */
export const archRegion = (scene: ArchScene, d: number, box: ContourBox): ContourRegion | null =>
  buildContourRegion(scene.spec, d, box);

/** Ép hộp ô nằm giữa hai chân khung (bản khung cạnh trên có thể rộng hơn bản dùng để chia bố cục) */
export const clampToFrame = (scene: ArchScene, barMm: number, box: ContourBox): ContourBox => {
  const outer = scene.spec.box;
  const x0 = Math.max(box.x, outer.x + barMm);
  const x1 = Math.min(box.x + box.w, outer.x + outer.w - barMm);
  return { x: x0, y: box.y, w: x1 - x0, h: box.h };
};

/** Ô có bị cung cắt không; ô không chạm cung đi đường dựng chữ nhật */
export const touchesArc = (scene: ArchScene, d: number, box: ContourBox): boolean =>
  isCutByContour(scene.spec, d, box);

const strips3D = (to3D: To3D, strips: ContourStrip[]): ContourStrip[] =>
  strips.map((s) => {
    const [x0, t0] = to3D(s.x0, s.t0);
    const [x1, t1] = to3D(s.x1, s.t1);
    return { x0, x1, t0, t1, b0: to3D(s.x0, s.b0)[1], b1: to3D(s.x1, s.b1)[1] };
  });

export const addRegionRing = (
  scene: ArchScene,
  outer: ContourRegion | null,
  inner: ContourRegion | null,
  zBack: number,
  zFront: number,
  material: BarMaterial
): void => {
  if (!outer) return;
  scene.collector.addExtrudedRing(
    strips3D(scene.to3D, ringToConvexStrips(outer, inner)),
    zBack,
    zFront,
    material.color,
    material.matId,
    material.edgeColor,
    material.edgeAlpha
  );
};

const regionPolygon3D = (scene: ArchScene, region: ContourRegion): Point2[] =>
  regionToPolygon(region).map(([x, y]) => scene.to3D(x, y));

/** Bộ cắt nét theo tấm (tọa độ 3D, giữ nguyên Z của hai đầu) */
export const regionLineClip = (scene: ArchScene, region: ContourRegion): LineClip => {
  const polygon = regionPolygon3D(scene, region);
  return (p1, p2) => {
    const segment = clipSegmentToConvex(polygon, [p1[0], p1[1]], [p2[0], p2[1]]);
    return segment ? [[segment[0][0], segment[0][1], p1[2]], [segment[1][0], segment[1][1], p2[2]]] : null;
  };
};

/** Ép điểm vào trong tấm (tọa độ 3D, giữ nguyên Z): kẹp X theo bề rộng tấm rồi kẹp Y theo cột tại X đó */
export const regionPointSnap = (scene: ArchScene, region: ContourRegion): ((p: Vec3) => Vec3) => {
  const cols = region.map((col) => {
    const [x, t] = scene.to3D(col.x, col.t);
    return { x, t, b: scene.to3D(col.x, col.b)[1] };
  });
  const first = cols[0].x;
  const last = cols[cols.length - 1].x;
  return ([px, py, pz]) => {
    const x = Math.max(first, Math.min(last, px));
    const k = Math.max(1, cols.findIndex((col) => col.x >= x));
    const a = cols[k - 1];
    const c = cols[k];
    const r = c.x - a.x > 1e-9 ? (x - a.x) / (c.x - a.x) : 0;
    const top = a.t + (c.t - a.t) * r;
    const bottom = a.b + (c.b - a.b) * r;
    return [x, Math.max(bottom, Math.min(top, py)), pz];
  };
};

/** Đường mòi góc tại các góc vuông thật của vành (góc nằm trên viền cong không có mòi) */
const addCornerLines = (
  scene: ArchScene,
  outer: ContourRegion,
  inner: ContourRegion,
  joint: string,
  zBack: number,
  zFront: number,
  color: Vec3
): void => {
  for (const isLeft of [true, false]) {
    const o = isLeft ? outer[0] : outer[outer.length - 1];
    const oNext = isLeft ? outer[1] : outer[outer.length - 2];
    const i = isLeft ? inner[0] : inner[inner.length - 1];
    for (const isTop of [true, false]) {
      const oy = isTop ? o.t : o.b;
      const iy = isTop ? i.t : i.b;
      const slope = Math.abs((isTop ? oNext.t : oNext.b) - oy);
      if (slope > 0.01 || Math.abs(iy - oy) < 1 || Math.abs(i.x - o.x) < 1) continue;
      const vertCovers =
        joint === '90_vert' ||
        (joint === '45_top_90_bot' && !isTop) ||
        (joint === 'd_left' && !isLeft) ||
        (joint === 'd_right' && isLeft);
      const horizCovers = joint === '90_horiz';
      const from: Point2 = horizCovers ? [o.x, iy] : vertCovers ? [i.x, oy] : [o.x, oy];
      const [ax, ay] = scene.to3D(from[0], from[1]);
      const [bx, by] = scene.to3D(i.x, iy);
      scene.collector.addLine([ax, ay, zFront], [bx, by, zFront], color, 0.55);
      scene.collector.addLine([ax, ay, zBack], [bx, by, zBack], color, 0.41);
    }
  }
};

interface ArchBarsOptions extends BarMaterial {
  /** Viền lùi và hộp của mép ngoài */
  d: number;
  box: ContourBox;
  /** Bản rộng từng cạnh thẳng; phần cong dùng bản cạnh trên */
  bars: EdgeInsets;
  zBack: number;
  zFront: number;
  joint?: string;
}

/** Vành 4 cạnh (khung đảo, cánh, gờ hèm, nẹp, gioăng) uốn theo viền */
export const addArchBars = (scene: ArchScene, options: ArchBarsOptions): void => {
  const { d, box, bars, zBack, zFront, joint } = options;
  const outer = archRegion(scene, d, box);
  if (!outer) return;
  const inner = archRegion(scene, d + bars.top, insetBox(box, bars));
  addRegionRing(scene, outer, inner, zBack, zFront, options);
  if (inner && joint && options.edgeColor) {
    addCornerLines(scene, outer, inner, joint, zBack, zFront, options.edgeColor);
  }
};

interface ArchFrameOptions extends BarMaterial {
  barMm: number;
  bottomMm: number;
  isOpenBottom: boolean;
  joint: string;
  zBack: number;
  zFront: number;
  hasInnerRebate: boolean;
  isCutAtApex: boolean;
  separateLegs: boolean;
}

/** Khung bao vòm: một vành chung cho cả bộ cửa */
export const addArchFrame = (scene: ArchScene, options: ArchFrameOptions): void => {
  const { spec, collector, to3D } = scene;
  const { barMm, bottomMm, isOpenBottom, joint, zBack, zFront, color, matId, edgeColor } = options;
  const box = spec.box;
  const bottom = isOpenBottom ? 0 : bottomMm;
  const bars = { left: barMm, top: barMm, right: barMm, bottom };
  addArchBars(scene, { d: 0, box, bars, zBack, zFront, joint, color, matId, edgeColor });

  if (options.hasInnerRebate) {
    const rebate = Math.max(8, Math.round(barMm * 0.28));
    const depth = (zFront - zBack) * 0.28;
    addArchBars(scene, {
      d: barMm,
      box: insetBox(box, { left: barMm, top: barMm, right: barMm, bottom }),
      bars: uniformInsets(rebate, isOpenBottom ? 0 : rebate),
      zBack: zBack + depth,
      zFront: zFront - depth,
      color: darkenColor(color, 0.92),
      matId,
      edgeColor,
      edgeAlpha: 0.4,
    });
  }

  if (!edgeColor) return;
  const cutLine = (from: Point2, to: Point2): void => {
    const [ax, ay] = to3D(from[0], from[1]);
    const [bx, by] = to3D(to[0], to[1]);
    collector.addLine([ax, ay, zFront], [bx, by, zFront], edgeColor, 0.75);
    collector.addLine([ax, ay, zBack], [bx, by, zBack], edgeColor, 0.55);
  };
  const xMid = box.x + box.w / 2;
  if (options.isCutAtApex || spec.isPointed) {
    const outerY = contourTopAt(spec, 0, xMid);
    const innerY = contourTopAt(spec, barMm, xMid);
    if (Number.isFinite(outerY) && Number.isFinite(innerY)) cutLine([xMid, outerY], [xMid, innerY]);
  }
  if (options.separateLegs && spec.legH > 2) {
    const springY = box.y + spec.archH;
    cutLine([box.x, springY], [box.x + barMm, springY]);
    cutLine([box.x + box.w - barMm, springY], [box.x + box.w, springY]);
  }
};

/** Tường bao quanh cửa: hình chữ nhật trừ viền ngoài của cửa */
export const addArchWall = (
  scene: ArchScene,
  zBack: number,
  zFront: number,
  material: BarMaterial
): void => {
  const box = scene.spec.box;
  const top = box.y - WALL_TOP_MM;
  const bottom = box.y + box.h;
  const wall: ContourRegion = [
    { x: box.x - WALL_SIDE_MM, t: top, b: bottom },
    { x: box.x + box.w + WALL_SIDE_MM, t: top, b: bottom },
  ];
  addRegionRing(scene, wall, archRegion(scene, 0, box), zBack, zFront, material);
};

interface ArchInfillOptions {
  d: number;
  paneBox: ContourBox;
  zCenter: number;
  paneType: PaneType;
  aluColor: Vec3;
  matId: MaterialId;
  cellNode: SceneCellNode;
  thicknessMm?: number;
  colorHex?: string;
  transparency?: number;
}

/** Vật liệu trong lòng cánh / ô Fix, cắt theo viền: kính, pano, lá sách, lưới, nan trang trí */
export const addArchInfill = (scene: ArchScene, options: ArchInfillOptions): void => {
  const { collector, to3D } = scene;
  const { d, paneBox, zCenter, paneType, aluColor, matId, cellNode } = options;
  const region = archRegion(scene, d, paneBox);
  if (!region) return;
  const glassThickM = Math.max(0.004, (options.thicknessMm ?? 8) * 0.001);
  const gasketHalf = (glassThickM + 0.006) / 2;
  addArchBars(scene, {
    d,
    box: paneBox,
    bars: uniformInsets(GASKET_MM),
    zBack: zCenter - gasketHalf,
    zFront: zCenter + gasketHalf,
    color: GASKET_COLOR,
    matId: 2,
  });

  const d0 = d + GASKET_MM;
  const innerBox = insetBox(paneBox, uniformInsets(GASKET_MM));
  const clear = archRegion(scene, d0, innerBox);
  const [x1, yTop] = to3D(paneBox.x, paneBox.y);
  const [x2, yBot] = to3D(paneBox.x + paneBox.w, paneBox.y + paneBox.h);
  const cx = (x1 + x2) / 2;
  const cy = (yTop + yBot) / 2;
  const pw = Math.max(0.01, x2 - x1);
  const ph = Math.max(0.01, yTop - yBot);
  const gT = GASKET_MM * 0.001;

  if (paneType === 'panel') {
    if (!clear) return;
    const edgeColor = darkenColor(aluColor, 0.65);
    const clip = regionLineClip(scene, clear);
    addRegionRing(scene, clear, null, zCenter - 0.007, zCenter + 0.007, { color: aluColor, matId, edgeColor });
    const slats = Math.max(2, Math.min(18, Math.floor(paneBox.h / 110)));
    for (let i = 1; i < slats; i++) {
      const sy = yBot + (ph * i) / slats;
      for (const z of [zCenter + 0.0075, zCenter - 0.0075]) {
        collector.addClippedLine([x1 + gT, sy, z], [x2 - gT, sy, z], edgeColor, 0.75, clip);
      }
    }
    return;
  }

  if (paneType === 'louver') {
    if (!clear) return;
    const edgeColor = darkenColor(aluColor, 0.65);
    const bladeCount = Math.max(3, Math.min(28, Math.floor(paneBox.h / 65)));
    const stepMm = (paneBox.h - GASKET_MM * 2) / bladeCount;
    for (let i = 0; i < bladeCount; i++) {
      const centerMm = paneBox.y + GASKET_MM + stepMm * (i + 0.5);
      const upper = chordAtY(clear, centerMm - stepMm * 0.46);
      const lower = chordAtY(clear, centerMm + stepMm * 0.46);
      if (!upper || !lower) continue;
      const left = Math.max(upper[0], lower[0]);
      const right = Math.min(upper[1], lower[1]);
      if (right - left < 10) continue;
      const [bx, by] = to3D((left + right) / 2, centerMm);
      const snap = collector.getSnapshotIndices();
      collector.addBox(bx, by, zCenter, (right - left) * 0.001, stepMm * 0.00092, 0.004, aluColor, matId, edgeColor, 0.4);
      collector.transformSince(snap, { pivotX: bx, pivotY: by, pivotZ: zCenter, rotX: 0.55 });
    }
    return;
  }

  const polygon = regionPolygon3D(scene, region);
  if (paneType === 'screen') {
    const meshColor: Vec3 = [0.22, 0.26, 0.3];
    collector.addTransConvexPolygon(polygon, zCenter + 0.002, 1, meshColor, 0.48);
    collector.addTransConvexPolygon(polygon, zCenter - 0.002, -1, meshColor, 0.48);
    return;
  }

  const effect = resolveGlassEffectAppearance(cellNode.glassVisualEffect, cellNode.glassVisualColor);
  const glassColor: Vec3 = effect?.color ?? hexToRgb01(options.colorHex || '#88ccff', [0.53, 0.8, 1.0]);
  const alpha = effect?.alpha ?? Math.max(0.08, Math.min(0.85, 0.55 - (options.transparency ?? 0.34) * 0.55));
  const zF = zCenter + glassThickM / 2;
  const zB = zCenter - glassThickM / 2;
  collector.addTransConvexPolygon(polygon, zF, 1, glassColor, alpha);
  collector.addTransConvexPolygon(polygon, zB, -1, glassColor, alpha);

  const clip = regionLineClip(scene, region);
  addGlassEffectDetails3D(
    collector,
    { x1, x2, yTop, yBot, zF, zB, clip },
    cellNode.glassVisualEffect,
    cellNode.glassSplitCount,
    cellNode.id
  );
  const diagLen = Math.min(pw, ph) * 0.28;
  const sheen: Vec3 = [0.92, 0.98, 1.0];
  collector.addClippedLine(
    [cx - diagLen * 0.6, cy - diagLen * 0.4, zF + 0.0005],
    [cx + diagLen * 0.4, cy + diagLen * 0.6, zF + 0.0005],
    sheen,
    0.45,
    clip
  );
  collector.addClippedLine(
    [cx - diagLen * 0.3, cy - diagLen * 0.55, zF + 0.0005],
    [cx + diagLen * 0.55, cy + diagLen * 0.3, zF + 0.0005],
    sheen,
    0.32,
    clip
  );

  const grille = cellNode.grilleConfig;
  if (!grille?.enabled || !grille.hasGrid) return;
  const grilleMaterial: BarMaterial = { color: hexToRgb01(grille.barColor || '#D4AF37', [0.83, 0.68, 0.21]), matId: 4 };
  const barMm = Math.max(8, grille.barWidth || 18);
  const cols = Math.max(1, grille.cols || 2);
  const rows = Math.max(1, grille.rows || 2);
  const addBar = (box: ContourBox): void =>
    addRegionRing(scene, archRegion(scene, d0, box), null, zCenter - 0.003, zCenter + 0.003, grilleMaterial);
  for (let c = 1; c < cols; c++) {
    addBar({ x: paneBox.x + (paneBox.w * c) / cols - barMm / 2, y: innerBox.y, w: barMm, h: innerBox.h });
  }
  for (let r = 1; r < rows; r++) {
    addBar({ x: innerBox.x, y: paneBox.y + (paneBox.h * r) / rows - barMm / 2, w: innerBox.w, h: barMm });
  }
};

/** Bản lề cánh cong: trên đoạn chân thẳng; chân ngắn thì bám theo viền */
export const resolveArchHinges = (
  region: ContourRegion,
  isLeft: boolean
): { x: number; y: number; h: number; xAt?: (yMm: number) => number } => {
  const end = isLeft ? region[0] : region[region.length - 1];
  const inward = isLeft ? 3 : -3;
  const top = Math.min(...region.map((col) => col.t));
  const bottom = Math.max(...region.map((col) => col.b));
  if (end.b - end.t >= HINGE_MIN_LEG_MM) return { x: end.x + inward, y: end.t, h: end.b - end.t };
  return {
    x: end.x + inward,
    y: top,
    h: bottom - top,
    xAt: (yMm) => {
      const chord = chordAtY(region, yMm);
      return chord ? chord[isLeft ? 0 : 1] + inward : end.x + inward;
    },
  };
};

/** Đặt tay nắm nằm trong thanh cánh: hạ xuống dưới cung và bám theo mép cánh */
export const fitArchHandle = (
  region: ContourRegion,
  isLeftStile: boolean,
  yMm: number,
  barMm: number,
  fallbackX: number
): { x: number; y: number } => {
  const top = Math.min(...region.map((col) => col.t));
  const bottom = Math.max(...region.map((col) => col.b));
  const y = Math.max(Math.min(top + 250, (top + bottom) / 2), Math.min(bottom - 150, yMm));
  const chord = chordAtY(region, y);
  if (!chord) return { x: fallbackX, y };
  return { x: isLeftStile ? chord[0] + barMm / 2 : chord[1] - barMm / 2, y };
};
