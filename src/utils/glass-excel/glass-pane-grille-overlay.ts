import React from 'react';
import { renderCadGrille } from '@/components/door-studio/cad-engine/components/cad-grille';
import type { GlassGrilleConfig } from '@/components/door-studio/studio-types';
import { withRenderedSvgImage } from '@/utils/svg-raster';
import type { BoxRect } from './glass-pane-shapes';

/** Khung vẽ logic của hình tấm kính (px); ảnh thật vẽ gấp đôi cho nét chỉ đồng sắc. */
export const PANE_VIEW_W = 320;
export const PANE_VIEW_H = 220;
export const PANE_PIXEL_RATIO = 2;
const GRILLE_LOAD_TIMEOUT_MS = 8000;

/**
 * Vẽ chỉ đồng (cùng bộ vẽ `renderCadGrille` của CAD Door Studio) lên mặt tấm, cắt theo đường viền tấm.
 * `tracePane` vạch lại path viền tấm vào ctx. NÉM LỖI khi rasterize hỏng hoặc quá thời gian.
 */
export async function drawGrilleOverlay(
  ctx: CanvasRenderingContext2D,
  box: BoxRect,
  grilleConfig: GlassGrilleConfig,
  tracePane: () => void,
): Promise<void> {
  const svgElement = React.createElement(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${PANE_VIEW_W} ${PANE_VIEW_H}`,
      width: PANE_VIEW_W * PANE_PIXEL_RATIO,
      height: PANE_VIEW_H * PANE_PIXEL_RATIO,
    },
    renderCadGrille(box.x, box.y, box.w, box.h, grilleConfig),
  );

  await withRenderedSvgImage(
    svgElement,
    {
      resolveSize: () => ({ widthPx: PANE_VIEW_W * PANE_PIXEL_RATIO, heightPx: PANE_VIEW_H * PANE_PIXEL_RATIO }),
      timeoutMs: GRILLE_LOAD_TIMEOUT_MS,
    },
    (img) => {
      ctx.save();
      try {
        tracePane();
        ctx.clip();
        ctx.drawImage(img, 0, 0, PANE_VIEW_W, PANE_VIEW_H);
      } finally {
        ctx.restore();
      }
    },
  );
}
