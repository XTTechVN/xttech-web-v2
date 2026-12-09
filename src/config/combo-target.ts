import type { ComboTarget } from '@/types';

export const COMBO_TARGET_MAP: Record<ComboTarget, string> = {
  frame: 'Khung bao',
  sash: 'Cánh',
  opening: 'Hướng mở',
  none: 'Không tự tính',
};

export const COMBO_TARGET_OPTIONS = (Object.keys(COMBO_TARGET_MAP) as ComboTarget[]).map((value) => ({
  value,
  label: COMBO_TARGET_MAP[value],
}));
