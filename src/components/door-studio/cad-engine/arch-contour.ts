/**
 * Hình học viền cửa dạng cong/vòm, thuần toán (mm, trục Y hướng xuống như CAD 2D).
 * Mọi dáng đều lồi: viền chi tiết = "viền cửa lùi d" ∩ "hộp chi tiết".
 * d chỉ lùi phần cong (và đỉnh phẳng); chân và đáy thẳng do hộp quyết định.
 */
import type { FrameShape } from '../studio-types';

export interface ContourBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type ContourCurve =
  /** Cung tròn; offset = khoảng tâm cung lệch qua bên kia trục giữa (vòm nhọn), 0 = một tâm */
  | { type: 'arc'; xMid: number; yCenter: number; r: number; offset: number }
  /** Elip; hasBottom = cạnh dưới cũng cong (tròn, elip) */
  | { type: 'ellipse'; cx: number; cy: number; rx: number; ry: number; hasBottom: boolean }
  | { type: 'corners'; r: number; topLeft: boolean; topRight: boolean; bottom: boolean };

export interface ArchSpec {
  box: ContourBox;
  curve: ContourCurve;
  /** Bán kính cong danh nghĩa (mm) */
  radius: number;
  /** Chiều cao phần vòm và phần chân thẳng (mm) */
  archH: number;
  legH: number;
  isPointed: boolean;
}

/** Một cột của vùng lồi: tại x, vùng trải từ t (trên) đến b (dưới) */
interface ContourCol {
  x: number;
  t: number;
  b: number;
}

/** Vùng lồi đơn điệu theo X, cột xếp tăng dần */
export type ContourRegion = ContourCol[];

/** Hình thang đứng: hai cạnh bên thẳng đứng tại x0, x1 */
export interface ContourStrip {
  x0: number;
  x1: number;
  t0: number;
  t1: number;
  b0: number;
  b1: number;
}

export type Point2 = [number, number];

const EPS = 1e-6;
const ARC_STEPS = 14;
const CORNER_STEPS = 6;

const arcHeight = (r: number, halfW: number): number => r - Math.sqrt(Math.max(0, r * r - halfW * halfW));
const pointedHeight = (r: number, halfW: number): number =>
  Math.sqrt(Math.max(0, r * r - (r - halfW) * (r - halfW)));

export const resolveArchSpec = (shape: FrameShape, box: ContourBox, radiusMm?: number): ArchSpec => {
  const { x, y, w, h } = box;
  const halfW = w / 2;
  const xMid = x + halfW;
  const manualR = radiusMm && radiusMm >= halfW ? radiusMm : undefined;

  const arc = (r: number, archH: number, offset = 0): ArchSpec => ({
    box,
    curve: { type: 'arc', xMid, yCenter: offset > 0 || shape.startsWith('arch_pointed') ? y + archH : y + r, r, offset },
    radius: r,
    archH,
    legH: Math.max(0, h - archH),
    isPointed: offset > EPS,
  });
  /** Vòm tròn một tâm tự động: cung khi H <= W/2, ngược lại bán nguyệt + chân */
  const autoSegment = (): ArchSpec => {
    const r = h <= halfW ? h / 2 + (w * w) / (8 * h) : halfW;
    const archH = Math.min(h, halfW);
    return {
      box,
      curve: { type: 'arc', xMid, yCenter: y + r, r, offset: 0 },
      radius: r,
      archH,
      legH: Math.max(0, h - archH),
      isPointed: false,
    };
  };
  const segment = (r: number): ArchSpec => {
    const archH = arcHeight(r, halfW);
    return archH > h + EPS ? autoSegment() : arc(r, archH);
  };
  const pointed = (r: number | undefined, autoArchH: number): ArchSpec => {
    let archH = r ? pointedHeight(r, halfW) : autoArchH;
    let radius = r ?? w / 4 + (archH * archH) / w;
    if (archH > h) {
      archH = h;
      radius = w / 4 + (h * h) / w;
    }
    // Vòm thấp hơn nửa rộng không thể là vòm nhọn lồi
    return radius < halfW - EPS ? autoSegment() : arc(radius, archH, Math.max(0, radius - halfW));
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, hasBottom: boolean): ArchSpec => ({
    box,
    curve: { type: 'ellipse', cx, cy, rx, ry, hasBottom },
    radius: rx,
    archH: hasBottom ? h / 2 : h,
    legH: 0,
    isPointed: false,
  });
  const corners = (r: number, topLeft: boolean, topRight: boolean, bottom: boolean): ArchSpec => ({
    box,
    curve: { type: 'corners', r, topLeft, topRight, bottom },
    radius: r,
    archH: r,
    legH: Math.max(0, h - r),
    isPointed: false,
  });
  const cornerR = (ratio: number, max: number): number => Math.min(Math.round(w * ratio), Math.round(h * ratio), max);

  switch (shape) {
    case 'arch_semicircle':
    case 'arch_semicircle_open':
      return halfW > h ? autoSegment() : arc(halfW, halfW);
    case 'arch_segment':
      return manualR ? segment(manualR) : autoSegment();
    case 'arch_segment_leg':
    case 'arch_segment_leg_open':
      return segment(manualR ?? w * 0.65);
    case 'arch_pointed':
      return pointed(manualR, h);
    case 'arch_pointed_leg':
      return pointed(manualR, Math.max(halfW, Math.min(h * 0.62, w * 0.85)));
    case 'arch_half':
      return ellipse(xMid, y + h, halfW, h, false);
    case 'quad_circle':
      return ellipse(x, y + h, w, h, false);
    case 'circle': {
      const r = Math.min(w, h) / 2;
      return ellipse(xMid, y + h / 2, r, r, true);
    }
    case 'ellipse':
      return ellipse(xMid, y + h / 2, halfW, h / 2, true);
    case 'round_top_2':
    case 'round_top_2_open':
      return corners(cornerR(0.25, 45), true, true, false);
    case 'round_top_left':
      return corners(cornerR(0.4, 50), true, false, false);
    case 'round_top_right':
      return corners(cornerR(0.4, 50), false, true, false);
    case 'round_4_corner':
      return corners(cornerR(0.15, 30), true, true, true);
    default:
      return corners(0, false, false, false);
  }
};

/** Tung độ cạnh trên của viền lùi d tại x; NaN nếu x nằm ngoài viền */
export const contourTopAt = (spec: ArchSpec, d: number, x: number): number => {
  const { box, curve } = spec;
  if (curve.type === 'arc') {
    const r = curve.r - d;
    const dx = Math.abs(x - curve.xMid) + curve.offset;
    if (r <= curve.offset) return NaN;
    // Ngoài tầm cung nhưng dáng có chân: phần chân do hộp chi tiết quyết định, đỉnh tại đường chân vòm
    if (dx > r + EPS) return spec.legH > 0.5 ? curve.yCenter : NaN;
    return curve.yCenter - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (curve.type === 'ellipse') {
    const rx = curve.rx - d;
    const ry = curve.ry - d;
    const u = rx > 0 ? (x - curve.cx) / rx : 2;
    return ry <= 0 || Math.abs(u) > 1 + EPS ? NaN : curve.cy - ry * Math.sqrt(Math.max(0, 1 - u * u));
  }
  const rr = curve.r - d;
  const fromLeft = curve.topLeft ? x - box.x : Infinity;
  const fromRight = curve.topRight ? box.x + box.w - x : Infinity;
  const side = Math.min(fromLeft, fromRight);
  if (rr <= 0 || side >= curve.r) return box.y + d;
  const dx = curve.r - side;
  return dx > rr + EPS ? NaN : box.y + curve.r - Math.sqrt(Math.max(0, rr * rr - dx * dx));
};

/** Tung độ cạnh dưới; dáng đáy thẳng trả về đáy cửa (không lùi d, hộp chi tiết quyết định) */
export const contourBottomAt = (spec: ArchSpec, d: number, x: number): number => {
  const { box, curve } = spec;
  if (curve.type === 'ellipse' && curve.hasBottom) {
    const top = contourTopAt(spec, d, x);
    return 2 * curve.cy - top;
  }
  if (curve.type === 'corners' && curve.bottom) {
    const rr = curve.r - d;
    const side = Math.min(x - box.x, box.x + box.w - x);
    const yBot = box.y + box.h;
    if (rr <= 0 || side >= curve.r) return yBot - d;
    const dx = curve.r - side;
    return dx > rr + EPS ? NaN : yBot - curve.r + Math.sqrt(Math.max(0, rr * rr - dx * dx));
  }
  return box.y + box.h;
};

/** Hoành độ lấy mẫu theo góc cung (dày ở chỗ viền dốc) và các điểm gãy của viền lùi d */
const sampleXs = (spec: ArchSpec, d: number, x0: number, x1: number): number[] => {
  const { box, curve } = spec;
  const xs: number[] = [x0, x1];
  if (curve.type === 'arc') {
    const r = curve.r - d;
    if (r <= curve.offset) return xs;
    const reach = Math.max(curve.xMid - x0, x1 - curve.xMid, 0) + curve.offset;
    const tMin = Math.acos(Math.min(1, reach / r));
    const tMax = Math.acos(curve.offset / r);
    for (let i = 0; i <= ARC_STEPS; i++) {
      const dx = r * Math.cos(tMin + ((tMax - tMin) * i) / ARC_STEPS) - curve.offset;
      xs.push(curve.xMid - dx, curve.xMid + dx);
    }
    xs.push(curve.xMid);
  } else if (curve.type === 'ellipse') {
    const rx = curve.rx - d;
    for (let i = 0; i <= ARC_STEPS; i++) {
      const dx = rx * Math.cos((i / ARC_STEPS) * (Math.PI / 2));
      xs.push(curve.cx - dx, curve.cx + dx);
    }
  } else {
    const rr = curve.r - d;
    if (rr > 0) {
      for (let i = 0; i <= CORNER_STEPS; i++) {
        const dx = rr * Math.cos((i / CORNER_STEPS) * (Math.PI / 2));
        xs.push(box.x + curve.r - dx, box.x + box.w - curve.r + dx);
      }
    }
  }
  const sorted = xs.filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1] > EPS);
};

/** Chia đôi tìm hoành độ đổi trạng thái của predicate giữa a và c; trả về điểm phía `true` */
const bisect = (a: number, c: number, predicate: (x: number) => boolean): number => {
  const atA = predicate(a);
  let lo = a;
  let hi = c;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (predicate(mid) === atA) lo = mid;
    else hi = mid;
  }
  return atA ? lo : hi;
};

/** Giao của viền cửa lùi d với hộp chi tiết; null khi không còn phần nào */
export const buildContourRegion = (spec: ArchSpec, d: number, clip: ContourBox): ContourRegion | null => {
  const x0 = clip.x;
  const x1 = clip.x + clip.w;
  const y0 = clip.y;
  const y1 = clip.y + clip.h;
  if (x1 - x0 <= EPS || y1 - y0 <= EPS) return null;

  const colAt = (x: number): ContourCol => ({
    x,
    t: Math.max(contourTopAt(spec, d, x), y0),
    b: Math.min(contourBottomAt(spec, d, x), y1),
  });
  const isValid = (x: number): boolean => {
    const col = colAt(x);
    return col.b - col.t > EPS;
  };

  const samples = sampleXs(spec, d, x0, x1);
  const xs: number[] = [];
  samples.forEach((x, i) => {
    const valid = isValid(x);
    if (valid) xs.push(x);
    const next = samples[i + 1];
    if (next === undefined) return;
    if (valid !== isValid(next)) {
      xs.push(bisect(x, next, isValid));
    } else if (valid) {
      // Điểm viền cong cắt đỉnh/đáy hộp
      if (contourTopAt(spec, d, x) > y0 !== contourTopAt(spec, d, next) > y0) {
        xs.push(bisect(x, next, (v) => contourTopAt(spec, d, v) > y0));
      }
      if (contourBottomAt(spec, d, x) < y1 !== contourBottomAt(spec, d, next) < y1) {
        xs.push(bisect(x, next, (v) => contourBottomAt(spec, d, v) < y1));
      }
    }
  });
  xs.sort((a, b) => a - b);

  const region = xs
    .filter((x, i) => i === 0 || x - xs[i - 1] > 1e-4)
    .map(colAt)
    .filter((col) => col.b >= col.t);
  if (region.length < 2 || region[region.length - 1].x - region[0].x < 0.5) return null;
  return region;
};

/** Vùng có bị viền cong cắt vào đỉnh hoặc đáy hộp không (chân thẳng không tính) */
export const isCutByContour = (spec: ArchSpec, d: number, clip: ContourBox): boolean => {
  const region = buildContourRegion(spec, d, clip);
  if (!region) return true;
  return region.some((col) => col.t > clip.y + 0.5 || col.b < clip.y + clip.h - 0.5);
};

const colInterp = (region: ContourRegion, x: number): ContourCol => {
  let i = 1;
  while (i < region.length - 1 && region[i].x < x) i++;
  const a = region[i - 1];
  const c = region[i];
  const k = c.x - a.x > EPS ? Math.max(0, Math.min(1, (x - a.x) / (c.x - a.x))) : 0;
  return { x, t: a.t + (c.t - a.t) * k, b: a.b + (c.b - a.b) * k };
};

/** Tách vành (outer trừ inner) thành các hình thang lồi; không có inner = tô đặc outer */
export const ringToConvexStrips = (outer: ContourRegion, inner: ContourRegion | null): ContourStrip[] => {
  const first = outer[0].x;
  const last = outer[outer.length - 1].x;
  const all = [...outer, ...(inner ?? [])]
    .map((col) => col.x)
    .filter((x) => x >= first && x <= last)
    .sort((a, b) => a - b);
  const xs = all.filter((x, i) => i === 0 || x - all[i - 1] > 1e-4);
  const strips: ContourStrip[] = [];
  const push = (x0: number, x1: number, t0: number, t1: number, b0: number, b1: number): void => {
    if (b0 - t0 > 0.01 || b1 - t1 > 0.01) strips.push({ x0, x1, t0, t1, b0, b1 });
  };

  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    const o0 = colInterp(outer, x0);
    const o1 = colInterp(outer, x1);
    const hasInner = inner !== null && x0 >= inner[0].x - 1e-3 && x1 <= inner[inner.length - 1].x + 1e-3;
    if (!hasInner) {
      push(x0, x1, o0.t, o1.t, o0.b, o1.b);
      continue;
    }
    const i0 = colInterp(inner, x0);
    const i1 = colInterp(inner, x1);
    const clamp = (v: number, col: ContourCol): number => Math.max(col.t, Math.min(col.b, v));
    push(x0, x1, o0.t, o1.t, clamp(i0.t, o0), clamp(i1.t, o1));
    push(x0, x1, clamp(i0.b, o0), clamp(i1.b, o1), o0.b, o1.b);
  }
  return strips;
};

export const regionToPolygon = (region: ContourRegion): Point2[] => {
  const points: Point2[] = [
    ...region.map((col): Point2 => [col.x, col.t]),
    ...[...region].reverse().map((col): Point2 => [col.x, col.b]),
  ];
  return points.filter(([x, y], i) => {
    const [px, py] = points[(i + points.length - 1) % points.length];
    return Math.abs(x - px) > 1e-4 || Math.abs(y - py) > 1e-4;
  });
};

/** Đoạn [trái, phải] của vùng tại tung độ y; null nếu đường ngang không cắt vùng */
export const chordAtY = (region: ContourRegion, y: number): [number, number] | null => {
  const polygon = regionToPolygon(region);
  const hits: number[] = [];
  polygon.forEach(([ax, ay], i) => {
    const [bx, by] = polygon[(i + 1) % polygon.length];
    if ((ay - y) * (by - y) <= 0 && Math.abs(by - ay) > EPS) hits.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
  });
  return hits.length >= 2 ? [Math.min(...hits), Math.max(...hits)] : null;
};

/** Cắt đoạn thẳng theo đa giác lồi (chiều đỉnh bất kỳ); null khi nằm hoàn toàn ngoài */
export const clipSegmentToConvex = (polygon: Point2[], p1: Point2, p2: Point2): [Point2, Point2] | null => {
  let area = 0;
  polygon.forEach(([x, y], i) => {
    const [nx, ny] = polygon[(i + 1) % polygon.length];
    area += x * ny - nx * y;
  });
  const sign = area >= 0 ? 1 : -1;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  let tIn = 0;
  let tOut = 1;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[(i + 1) % polygon.length];
    const ex = bx - ax;
    const ey = by - ay;
    const at = sign * (ex * (p1[1] - ay) - ey * (p1[0] - ax));
    const slope = sign * (ex * dy - ey * dx);
    if (Math.abs(slope) < 1e-12) {
      if (at < 0) return null;
      continue;
    }
    const t = -at / slope;
    if (slope > 0) tIn = Math.max(tIn, t);
    else tOut = Math.min(tOut, t);
  }
  if (tIn >= tOut) return null;
  return [
    [p1[0] + dx * tIn, p1[1] + dy * tIn],
    [p1[0] + dx * tOut, p1[1] + dy * tOut],
  ];
};
