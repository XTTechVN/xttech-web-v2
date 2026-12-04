import { parseDoorSystemConfig } from '@/components/door-studio/door-thumbnail';
import { renderParsedDoorCadPng } from '@/components/door-studio/utils/door-cad-png';
import type { SceneCellNode } from '@/components/door-studio/studio-types';
import { GlassOrderPositionVisual } from '@/types';
import { DoorGlassSection, ExcelImageAsset } from './glass-excel-types';
import { dataUrlToPngBytes } from './glass-pane-canvas';

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isSceneCellNode(val: unknown): val is SceneCellNode {
  if (!isRecord(val)) return false;
  return typeof val.id === 'string' || typeof val.sashType === 'string' || Array.isArray(val.children);
}

function asNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function asStr(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

function renderFallbackDoorPng(
  code: string,
  doorName: string,
  widthMm: number,
  heightMm: number,
): { bytes: Uint8Array; widthPx: number; heightPx: number } {
  const widthPx = 420;
  const heightPx = 420;
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { bytes: new Uint8Array(), widthPx, heightPx };
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, widthPx, heightPx);

    const safeW = widthMm > 0 ? widthMm : 900;
    const safeH = heightMm > 0 ? heightMm : 1200;
    const scale = Math.min(270 / safeW, 270 / safeH);
    const fw = Math.max(90, Math.round(safeW * scale));
    const fh = Math.max(90, Math.round(safeH * scale));
    const ox = Math.round((widthPx - fw) / 2);
    const oy = Math.round((heightPx - fh) / 2) - 8;
    const frameT = 10;

    ctx.fillStyle = '#475569';
    ctx.fillRect(ox, oy, fw, fh);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(ox + frameT, oy + frameT, fw - frameT * 2, fh - frameT * 2);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox, oy, fw, fh);
    ctx.strokeRect(ox + frameT, oy + frameT, fw - frameT * 2, fh - frameT * 2);

    ctx.fillStyle = '#045863';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, ox + fw / 2, oy + fh / 2 - 10);
    ctx.fillStyle = '#334155';
    ctx.font = '12px Arial, sans-serif';
    ctx.fillText(doorName.slice(0, 28), ox + fw / 2, oy + fh / 2 + 12);

    ctx.fillStyle = '#045863';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(
      widthMm > 0 ? `Phủ bì: ${Math.round(safeW)} × ${Math.round(safeH)} mm` : 'Bản vẽ tham chiếu',
      widthPx / 2,
      oy + fh + 26,
    );
    return { bytes: dataUrlToPngBytes(canvas.toDataURL('image/png')), widthPx, heightPx };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function captureDoorPositionCadPng(
  visual: GlassOrderPositionVisual | null,
  fallbackCode: string,
  fallbackName: string,
): Promise<{ bytes: Uint8Array; widthPx: number; heightPx: number }> {
  const sc = visual?.systemConfig;
  if (!visual || !isRecord(sc) || !isSceneCellNode(sc.rootCell)) {
    return renderFallbackDoorPng(
      visual?.positionCode || fallbackCode,
      visual?.doorName || fallbackName,
      visual?.width || 0,
      visual?.height || 0,
    );
  }

  try {
    const w = visual.width > 0 ? visual.width : asNum(sc.w, 900);
    const h = visual.height > 0 ? visual.height : asNum(sc.h, 1200);
    const cfg = parseDoorSystemConfig(
      {
        ...sc,
        w,
        h,
        aluminumColor: visual.aluminumColor || asStr(sc.aluminumColor, '#4A5568'),
        hardwareColor: asStr(sc.hardwareColor, '#1A202C'),
        frameShape: asStr(sc.frameShape, 'rect'),
      },
      w,
      h,
    );
    return await renderParsedDoorCadPng(cfg, {
      hideDimensions: false,
      scale: 1.15,
      idKey: `excel-${visual.positionId}`,
    });
  } catch {
    return renderFallbackDoorPng(
      visual.positionCode || fallbackCode,
      visual.doorName || fallbackName,
      visual.width,
      visual.height,
    );
  }
}

export async function captureAllDoorSectionAssets(
  sections: DoorGlassSection[],
  startFileIndex: number,
): Promise<Map<string, ExcelImageAsset>> {
  const assetMap = new Map<string, ExcelImageAsset>();
  let fileIdx = startFileIndex;
  for (const sec of sections) {
    if (sec.isManualGroup) continue;
    const snap = await captureDoorPositionCadPng(sec.visual, sec.positionCode, sec.doorName);
    if (snap.bytes.length > 0) {
      assetMap.set(sec.sectionKey, {
        id: `door_${fileIdx}`,
        fileName: `image${fileIdx}.png`,
        bytes: snap.bytes,
        widthPx: snap.widthPx,
        heightPx: snap.heightPx,
      });
      fileIdx += 1;
    }
  }
  return assetMap;
}
