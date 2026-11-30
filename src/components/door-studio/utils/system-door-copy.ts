import type { Door, DoorCreate } from '@/types';

interface StudioFrameState {
  w: number;
  h: number;
  frameShape: string;
  /** Hệ nhôm đang chọn và hệ nhôm lúc nạp cửa */
  seriesId?: number;
  loadedSeriesId?: number;
}

// Bản sao mẫu cửa hệ thống: trường không đổi giữ giá trị gốc.
// `specification` chỉ ghi lại khi đổi kích thước, dạng khung hoặc hệ nhôm.
export function buildSystemDoorCopyPayload(payload: DoorCreate, source: Door, current: StudioFrameState): DoorCreate {
  const config = source.systemConfig ?? {};
  const seriesChanged = current.seriesId !== current.loadedSeriesId;
  // 1400 × 1600, khung chữ nhật là giá trị Studio dùng khi cấu hình gốc không khai báo
  const frameChanged =
    seriesChanged ||
    Number(current.w) !== (Number(config.w) || 1400) ||
    Number(current.h) !== (Number(config.h) || 1600) ||
    current.frameShape !== (config.frameShape || 'rect');

  return {
    ...payload,
    code: payload.code || undefined,
    doorSeriesId: seriesChanged ? payload.doorSeriesId : (source.doorSeriesId ?? null),
    specification: frameChanged ? payload.specification : (source.specification ?? undefined),
    imageB64: payload.imageB64 ?? source.imageB64 ?? undefined,
  };
}
