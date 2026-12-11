import type { GlassGrilleConfig } from '../studio-types';

/** Một hoa văn đúc đã quy đổi về hệ tọa độ vẽ (tâm, kích thước, góc xoay). */
export interface ResolvedGrilleMotif {
  id: string;
  motifType: string;
  name?: string;
  accessoryCode?: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotation: number;
}

/** Hình học chỉ đồng trên một mặt kính, cùng hệ tọa độ với (gx, gy, gw, gh). */
export interface GrilleGeometry {
  hasGrid: boolean;
  hasBorder: boolean;
  hasCorner: boolean;
  barColor: string;
  barWidth: number;
  /** Bề rộng nét nan sau khi quy đổi (tối thiểu 1.2 đơn vị vẽ). */
  bw: number;
  cols: number;
  rows: number;
  scaleX: number;
  scaleY: number;
  /** Khoảng cách nan viền tới mép kính. */
  bOffset: number;
  /** Khoảng cách từ mép ngoài tới đường nan góc. */
  cDist: number;
  /** Tọa độ x các thanh nan dọc. */
  vBars: number[];
  /** Tọa độ y các thanh nan ngang. */
  hBars: number[];
  motifs: ResolvedGrilleMotif[];
}

/**
 * Quy đổi cấu hình chỉ đồng (mm theo `glassW` × `glassH`) về khung vẽ (gx, gy, gw, gh).
 * Nguồn chuẩn của hình CAD Door Studio; trả null khi không bật chỉ đồng.
 */
export function resolveGrilleGeometry(
  gx: number,
  gy: number,
  gw: number,
  gh: number,
  grilleConfig?: GlassGrilleConfig | null,
): GrilleGeometry | null {
  if (!grilleConfig || !grilleConfig.enabled) return null;
  const {
    hasGrid,
    hasBorder,
    hasCorner,
    barColor = '#D4AF37',
    barWidth = 6,
    cols = 1,
    rows = 1,
    borderOffset = 95,
    cornerSize = 180,
    colPositions,
    rowPositions,
    motifs = [],
  } = grilleConfig;

  const origW = grilleConfig.glassW || gw || 1;
  const origH = grilleConfig.glassH || gh || 1;
  const scaleX = gw / origW;
  const scaleY = gh / origH;
  const bw = Math.max(1.2, barWidth * scaleX);

  const bOffset = borderOffset * scaleX;
  const cDist = cornerSize * scaleX; // Khoảng cách từ mép ngoài tới đường nan góc (180mm)

  // Tọa độ các thanh nan dọc
  const vBars = (colPositions && colPositions.length === cols - 1)
    ? colPositions.map((pos) => gx + pos * scaleX)
    : Array.from({ length: cols - 1 }).map((_, i) => gx + ((i + 1) / cols) * gw);

  // Tọa độ các thanh nan ngang
  const hBars = (rowPositions && rowPositions.length === rows - 1)
    ? rowPositions.map((pos) => gy + pos * scaleY)
    : Array.from({ length: rows - 1 }).map((_, i) => gy + ((i + 1) / rows) * gh);

  const resolvedMotifs: ResolvedGrilleMotif[] = motifs.map((m) => ({
    id: m.id,
    motifType: m.motifType || 'flower_classic',
    name: m.name,
    accessoryCode: m.accessoryCode,
    cx: gx + (m.x ?? origW / 2) * scaleX,
    cy: gy + (m.y ?? origH / 2) * scaleY,
    w: Math.max(8, (m.width || 100) * scaleX),
    h: Math.max(8, (m.height || 100) * scaleY),
    rotation: m.rotation || 0,
  }));

  return {
    hasGrid: Boolean(hasGrid),
    hasBorder: Boolean(hasBorder),
    hasCorner: Boolean(hasCorner),
    barColor,
    barWidth,
    bw,
    cols,
    rows,
    scaleX,
    scaleY,
    bOffset,
    cDist,
    vBars,
    hBars,
    motifs: resolvedMotifs,
  };
}
