import React from 'react';
import { DoorCadRenderer } from '../cad-engine/door-cad-renderer';
import { parseDoorSystemConfig, type ParsedDoorSystemConfig } from '../door-thumbnail';
import { rasterizeReactSvg } from '@/utils/svg-raster';

export interface DoorCadPngOptions {
  hideDimensions?: boolean;
  /** Cạnh dài nhất của PNG (px); bỏ trống thì dùng scale */
  maxSidePx?: number;
  /** Hệ số nhân theo viewBox khi không đặt maxSidePx */
  scale?: number;
  /** Định danh duy nhất cho các id SVG (gradient, clipPath) */
  idKey?: string;
}

export interface DoorCadPngResult {
  bytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

/**
 * Vẽ cửa CAD từ cấu hình đã parse ra PNG nền trắng.
 * NÉM LỖI khi không vẽ được (không rootCell, không có canvas/svg, rasterize hỏng); không trả ảnh giả.
 */
export async function renderParsedDoorCadPng(
  cfg: ParsedDoorSystemConfig,
  options: DoorCadPngOptions = {},
): Promise<DoorCadPngResult> {
  if (!cfg.rootCell) throw new Error('Cửa chưa có bản vẽ (rootCell)');
  if (typeof document === 'undefined') throw new Error('Không có môi trường trình duyệt');

  const { hideDimensions = false, maxSidePx, scale = 1.15, idKey = 'png' } = options;
  const element = React.createElement(DoorCadRenderer, {
    id: `door-png-${idKey}`,
    hideDimensions,
    w: cfg.w,
    h: cfg.h,
    aluminumColor: cfg.aluminumColor,
    hardwareColor: cfg.hardwareColor,
    frameShape: cfg.frameShape,
    rootCell: cfg.rootCell,
    frameConfig: cfg.frameConfig,
    sashConfig: cfg.sashConfig,
    selectedCellId: null,
    onSelectCell: () => {},
  });

  return rasterizeReactSvg(element, {
    resolveSize: (vbW, vbH) => {
      const factor = maxSidePx ? maxSidePx / Math.max(vbW, vbH) : scale;
      return {
        widthPx: Math.max(1, Math.round(vbW * factor)),
        heightPx: Math.max(1, Math.round(vbH * factor)),
      };
    },
  });
}

/** Ảnh xem trước gửi BE: bỏ kích thước, tối đa 320 px. Ném lỗi nếu vẽ thất bại. */
export async function renderDoorCadPng(
  renderConfig: Record<string, unknown>,
  options: DoorCadPngOptions = { hideDimensions: true, maxSidePx: 320 },
): Promise<DoorCadPngResult> {
  return renderParsedDoorCadPng(parseDoorSystemConfig(renderConfig), options);
}
