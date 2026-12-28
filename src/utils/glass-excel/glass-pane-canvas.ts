import { ArchConfig, FrameShape, GlassGrilleConfig } from '@/components/door-studio/studio-types';
import type { GlassPaneArchFields } from '@/types';
import { dataUrlToPngBytes } from '@/utils/svg-raster';
import { ExcelImageAsset, GroupedSpecPane } from './glass-excel-types';
import { resolvePaneGrilleGeometry } from './glass-grille-summary';
import { drawGrilleOverlay, PANE_PIXEL_RATIO, PANE_VIEW_H, PANE_VIEW_W } from './glass-pane-grille-overlay';
import { isTemplateCutShape, resolveHalfArchGeometry } from './glass-pane-half-arch';
import { ArchOverlayMeta, BoxRect, tracePaneShape } from './glass-pane-shapes';

const PANE_CANVAS_W = PANE_VIEW_W * PANE_PIXEL_RATIO;
const PANE_CANVAS_H = PANE_VIEW_H * PANE_PIXEL_RATIO;

export interface GlassPanePngResult { bytes: Uint8Array; widthPx: number; heightPx: number }

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - dx * 4.5 - dy * 2.5, y - dy * 4.5 + dx * 2.5);
  ctx.lineTo(x - dx * 4.5 + dy * 2.5, y - dy * 4.5 - dx * 2.5);
  ctx.closePath();
  ctx.fill();
}

function drawPaneDimensions(ctx: CanvasRenderingContext2D, box: BoxRect, wMm: number, hMm: number): void {
  ctx.strokeStyle = '#045863';
  ctx.fillStyle = '#045863';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([]);

  const yDim = box.y + box.h + 17;
  ctx.beginPath();
  ctx.moveTo(box.x, box.y + box.h + 3); ctx.lineTo(box.x, yDim + 5);
  ctx.moveTo(box.x + box.w, box.y + box.h + 3); ctx.lineTo(box.x + box.w, yDim + 5);
  ctx.moveTo(box.x, yDim); ctx.lineTo(box.x + box.w, yDim);
  ctx.stroke();
  drawArrow(ctx, box.x, yDim, -1, 0);
  drawArrow(ctx, box.x + box.w, yDim, 1, 0);

  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`Rộng: ${Math.round(wMm)} mm`, box.x + box.w / 2, yDim + 4);

  const xDim = box.x + box.w + 17;
  ctx.beginPath();
  ctx.moveTo(box.x + box.w + 3, box.y); ctx.lineTo(xDim + 5, box.y);
  ctx.moveTo(box.x + box.w + 3, box.y + box.h); ctx.lineTo(xDim + 5, box.y + box.h);
  ctx.moveTo(xDim, box.y); ctx.lineTo(xDim, box.y + box.h);
  ctx.stroke();
  drawArrow(ctx, xDim, box.y, 0, -1);
  drawArrow(ctx, xDim, box.y + box.h, 0, 1);

  ctx.save();
  ctx.translate(xDim + 13, box.y + box.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle';
  ctx.fillText(`Cao: ${Math.round(hMm)} mm`, 0, 0);
  ctx.restore();
}

/** Tô nền kính trong đường viền tấm. */
function drawGlassFill(ctx: CanvasRenderingContext2D, tracePane: () => void): void {
  tracePane();
  ctx.fillStyle = '#E0F2FE';
  ctx.fill();
}

/** Hai vạch phản quang trên mặt kính (chỉ vẽ khi tấm không có chỉ đồng). */
function drawGlassReflection(ctx: CanvasRenderingContext2D, box: BoxRect, tracePane: () => void): void {
  ctx.save();
  tracePane();
  ctx.clip();
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.5;
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy + 14); ctx.lineTo(cx + 8, cy - 16);
  ctx.moveTo(cx - 6, cy + 18); ctx.lineTo(cx + 18, cy - 10);
  ctx.stroke();
  ctx.restore();
}

/** Nét viền tấm kính. */
function drawPaneOutline(ctx: CanvasRenderingContext2D, tracePane: () => void, dashed: boolean): void {
  tracePane();
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 2;
  // Nét đứt: hình bao của tấm cắt theo dưỡng, không phải đường cắt.
  ctx.setLineDash(dashed ? [6, 4] : []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawArchOverlay(ctx: CanvasRenderingContext2D, box: BoxRect, archMeta: ArchOverlayMeta | null): void {
  if (!archMeta || archMeta.legMm <= 1) return;
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(box.x, archMeta.ySpringPx);
  ctx.lineTo(box.x + box.w, archMeta.ySpringPx);
  ctx.stroke();
  ctx.restore();
  if (archMeta.label) {
    ctx.fillStyle = '#0369A1';
    ctx.font = 'bold 9.5px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(archMeta.label, box.x + box.w / 2, Math.min(box.y + box.h - 4, archMeta.ySpringPx + 13));
  }
}

function drawBadge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fontPx: number): void {
  if (!text) return;
  ctx.fillStyle = '#0369A1';
  ctx.font = `bold ${fontPx}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

/**
 * Vẽ hình một tấm kính (viền theo hình dạng, nền kính, chỉ đồng nếu có, kích thước) ra PNG 2x.
 * Chỉ đồng lỗi/quá thời gian: vẽ tấm thường và báo qua `onGrilleError`, không làm hỏng ảnh.
 */
export async function renderGlassPanePng(
  widthMm: number, heightMm: number, frameShape: FrameShape, archConfig: ArchConfig | null,
  archFields?: GlassPaneArchFields | null,
  grilleConfig?: GlassGrilleConfig | null,
  onGrilleError?: (error: unknown) => void,
): Promise<GlassPanePngResult> {
  const canvas = document.createElement('canvas');
  canvas.width = PANE_CANVAS_W;
  canvas.height = PANE_CANVAS_H;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { bytes: new Uint8Array(), widthPx: PANE_CANVAS_W, heightPx: PANE_CANVAS_H };
    ctx.scale(PANE_PIXEL_RATIO, PANE_PIXEL_RATIO);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PANE_VIEW_W, PANE_VIEW_H);

    const [safeW, safeH] = [Math.max(50, widthMm), Math.max(50, heightMm)];
    const scale = Math.min(196 / safeW, 136 / safeH);
    const [drawW, drawH] = [Math.max(48, Math.min(196, Math.round(safeW * scale))), Math.max(42, Math.min(136, Math.round(safeH * scale)))];
    const box: BoxRect = { x: Math.round((PANE_VIEW_W - 38 - drawW) / 2) + 8, y: Math.round((PANE_VIEW_H - 36 - drawH) / 2) + 8, w: drawW, h: drawH };
    const tracePane = () => tracePaneShape(ctx, box, safeW, safeH, frameShape, archConfig, archFields);
    const { archMeta, badge, subBadge } = tracePane();

    drawGlassFill(ctx, tracePane);
    let grilleDrawn = false;
    if (grilleConfig && resolvePaneGrilleGeometry(grilleConfig, widthMm, heightMm, archFields)) {
      try {
        await drawGrilleOverlay(ctx, box, grilleConfig, tracePane);
        grilleDrawn = true;
      } catch (error) {
        onGrilleError?.(error);
      }
    }
    if (!grilleDrawn) drawGlassReflection(ctx, box, tracePane);
    drawPaneOutline(ctx, tracePane, isTemplateCutShape(archFields?.paneShape));

    const cx = box.x + box.w / 2;
    drawArchOverlay(ctx, box, archMeta);
    drawBadge(ctx, badge, cx, 4, 10);
    drawBadge(ctx, subBadge, cx, 17, 9.5);
    // Nửa vòm có cung cắt đáy: đường kích thước ngang đo đúng cạnh đáy thực.
    const halfArch = resolveHalfArchGeometry(safeW, safeH, archFields);
    const bottomW = halfArch ? halfArch.bottomRightX - halfArch.bottomLeftX : safeW;
    const dimBox: BoxRect = halfArch
      ? { ...box, x: box.x + (box.w * halfArch.bottomLeftX) / safeW, w: (box.w * bottomW) / safeW }
      : box;
    drawPaneDimensions(ctx, dimBox, bottomW, safeH);
    return { bytes: dataUrlToPngBytes(canvas.toDataURL('image/png')), widthPx: PANE_CANVAS_W, heightPx: PANE_CANVAS_H };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Vẽ hình cho mỗi nhóm hình học một lần. Lỗi chỉ đồng chỉ ghi log một lần cho cả lượt xuất. */
export async function renderAllPaneAssets(specGroups: GroupedSpecPane[]): Promise<Map<string, ExcelImageAsset>> {
  const assetMap = new Map<string, ExcelImageAsset>();
  let nextIdx = 1;
  let grilleErrorLogged = false;
  const onGrilleError = (error: unknown): void => {
    if (grilleErrorLogged) return;
    grilleErrorLogged = true;
    console.warn('[glass-excel] Không vẽ được chỉ đồng lên hình tấm kính, dùng hình tấm thường.', error);
  };
  for (const group of specGroups) {
    if (assetMap.has(group.geometryKey)) continue;
    const rendered = await renderGlassPanePng(
      group.widthMm, group.heightMm, group.frameShape, group.archConfig, group, group.grilleConfig, onGrilleError,
    );
    if (rendered.bytes.length > 0) {
      assetMap.set(group.geometryKey, { id: `pane_${nextIdx}`, fileName: `image${nextIdx}.png`, ...rendered });
      nextIdx += 1;
    }
  }
  return assetMap;
}
