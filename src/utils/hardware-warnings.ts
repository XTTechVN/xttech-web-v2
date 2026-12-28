import type { HardwareWarningItem } from '@/types';

/** Tách cảnh báo thiếu vật tư khỏi cảnh báo dáng cửa chưa tính thanh uốn */
export const splitHardwareWarnings = (warnings?: HardwareWarningItem[] | null) => {
  const list = warnings ?? [];
  return {
    shortageWarnings: list.filter((w) => w.code !== 'shape_not_bent'),
    shapeWarnings: list.filter((w) => w.code === 'shape_not_bent'),
  };
};
