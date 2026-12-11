import { resolveGrilleGeometry, type GrilleGeometry } from '@/components/door-studio/cad-engine/grille-geometry';
import { resolveMotifDef } from '@/components/door-studio/panels/grille-motif-svgs';
import { GRILLE_COLORS, type GlassGrilleConfig } from '@/components/door-studio/studio-types';
import type { GlassPaneArchFields } from '@/types';
import { resolveHalfArchGeometry } from './glass-pane-half-arch';

const EMPTY_SUMMARY = '—';

const roundMm = (value: number): number => Math.round(value);

/** Chỉ đồng có ít nhất một nét được vẽ (nan lưới, nan viền, nan góc hoặc hoa văn). */
export function hasVisibleGrille(geo: GrilleGeometry | null): geo is GrilleGeometry {
  if (!geo) return false;
  const hasGridBars = geo.hasGrid && geo.vBars.length + geo.hBars.length > 0;
  return hasGridBars || geo.hasBorder || geo.hasCorner || geo.motifs.length > 0;
}

/**
 * Hình học chỉ đồng quy về mm thật của tấm, gốc tại góc trái-trên.
 * Tấm nửa vòm dùng cùng hình chữ nhật bao (`boxHeightMm`) như khi vẽ hình tấm.
 */
export function resolvePaneGrilleGeometry(
  cfg: GlassGrilleConfig | null | undefined,
  widthMm: number,
  heightMm: number,
  archFields?: GlassPaneArchFields | null,
): GrilleGeometry | null {
  if (!cfg || !cfg.enabled || widthMm <= 0 || heightMm <= 0) return null;
  const boxHeightMm = resolveHalfArchGeometry(widthMm, heightMm, archFields)?.boxHeightMm ?? heightMm;
  const geo = resolveGrilleGeometry(0, 0, widthMm, boxHeightMm, cfg);
  return hasVisibleGrille(geo) ? geo : null;
}

function normalizeRotation(deg: number): number {
  return ((roundMm(deg) % 360) + 360) % 360;
}

/**
 * Chữ ký hình học chỉ đồng để gom mã kính: '' khi không có chỉ đồng.
 * Gồm màu, bề rộng nan, vị trí nan, nan viền/góc, hoa văn (loại + mã linh kiện + vị trí/kích thước/góc xoay);
 * bỏ giá, id và tên.
 */
export function buildGrilleSignature(
  cfg: GlassGrilleConfig | null | undefined,
  widthMm: number,
  heightMm: number,
  archFields?: GlassPaneArchFields | null,
): string {
  const geo = resolvePaneGrilleGeometry(cfg, widthMm, heightMm, archFields);
  if (!geo) return '';
  const parts: string[] = [`c=${geo.barColor.toLowerCase()}`, `w=${roundMm(geo.barWidth)}`];
  if (geo.hasGrid && geo.vBars.length + geo.hBars.length > 0) {
    parts.push(`v=${geo.vBars.map(roundMm).join(',')}`, `h=${geo.hBars.map(roundMm).join(',')}`);
  }
  if (geo.hasBorder) parts.push(`b=${roundMm(geo.bOffset)}`);
  if (geo.hasCorner) parts.push(`k=${roundMm(geo.bOffset)}/${roundMm(geo.cDist)}`);
  const motifParts = geo.motifs
    .map((m) => [
      resolveMotifDef(m.motifType).def.id,
      m.accessoryCode || '',
      `${roundMm(m.cx)},${roundMm(m.cy)}`,
      `${roundMm(m.w)}x${roundMm(m.h)}`,
      normalizeRotation(m.rotation),
    ].join('/'))
    .sort();
  if (motifParts.length > 0) parts.push(`m=${motifParts.join(';')}`);
  return parts.join('~');
}

function resolveGrilleColorName(barColor: string): string {
  const hex = barColor.trim().toLowerCase();
  return GRILLE_COLORS.find((c) => c.colorHex.toLowerCase() === hex)?.name || barColor;
}

function formatMmList(values: number[]): string {
  return `${values.map(roundMm).join('; ')} mm`;
}

function formatMotifGroups(geo: GrilleGeometry): string | null {
  const groups = new Map<string, { label: string; count: number }>();
  for (const m of geo.motifs) {
    const name = m.name?.trim() || resolveMotifDef(m.motifType).def.name;
    const code = m.accessoryCode?.trim() || '';
    const key = `${name}|${code}`;
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { label: code ? `${name} (${code})` : name, count: 1 });
  }
  if (groups.size === 0) return null;
  return `Hoa văn: ${Array.from(groups.values()).map((g) => `${g.label} × ${g.count}`).join('; ')}`;
}

/** Mô tả chỉ đồng nhiều dòng cho cột "Chỉ đồng" của Excel; "—" khi không có. */
export function formatGrilleSummary(
  cfg: GlassGrilleConfig | null | undefined,
  widthMm: number,
  heightMm: number,
  archFields?: GlassPaneArchFields | null,
): string {
  const geo = resolvePaneGrilleGeometry(cfg, widthMm, heightMm, archFields);
  if (!geo) return EMPTY_SUMMARY;
  const lines: string[] = [`Màu: ${resolveGrilleColorName(geo.barColor)} · nan rộng ${roundMm(geo.barWidth)} mm`];
  if (geo.hasGrid && geo.vBars.length + geo.hBars.length > 0) {
    lines.push(`Lưới: ${geo.vBars.length + 1} cột × ${geo.hBars.length + 1} hàng`);
    if (geo.vBars.length > 0) lines.push(`Nan dọc cách mép trái: ${formatMmList(geo.vBars)}`);
    if (geo.hBars.length > 0) lines.push(`Nan ngang cách mép trên: ${formatMmList(geo.hBars)}`);
  }
  if (geo.hasBorder) lines.push(`Nan viền: cách mép ${roundMm(geo.bOffset)} mm`);
  if (geo.hasCorner) lines.push(`Nan góc: 4 góc, cạnh ${roundMm(geo.cDist)} mm từ mép`);
  const motifLine = formatMotifGroups(geo);
  if (motifLine) lines.push(motifLine);
  return lines.join('\n');
}
