import { CAD_CONFIG, LeverHandleStyle } from '../cad-engine/cad-config';
import type { DoorSystemFamily } from '../studio-types';

const FAMILY_HANDLE_STYLE: Record<DoorSystemFamily, LeverHandleStyle> = {
  'Cửa đi mở quay': 'door',
  'Cửa đi lùa': 'door',
  'Cửa sổ mở quay/Hất': 'window',
  'Cửa sổ lùa': 'window',
  'Cửa xếp trượt': 'door',
  'Cửa trượt quay': 'door',
};

/**
 * Kiểu tay gạt của cả bộ cửa: theo hệ cánh đã chọn; mẫu thiếu hoặc không nhận ra hệ cánh
 * thì phân loại theo chiều cao. Nguồn duy nhất cho bản vẽ 2D và mô hình 3D.
 */
export const resolveLeverHandleStyle = (
  family: DoorSystemFamily | undefined,
  doorHeightMm: number
): LeverHandleStyle =>
  (family && FAMILY_HANDLE_STYLE[family]) ||
  (doorHeightMm < CAD_CONFIG.SASH.DOOR_MIN_HEIGHT_MM ? 'window' : 'door');
