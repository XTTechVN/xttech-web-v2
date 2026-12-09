import { AccessoryCombo, Brand } from '@/types';
import type { ComboSettingsControl } from '../../hooks/use-combo-settings';

export type ComboCategoryTab = 'frame' | 'sash' | 'opening' | 'all' | 'individual';

export function getEffectiveComboPrice(combo: AccessoryCombo): number {
  if ((combo.totalComboPrice || 0) > 0) {
    return combo.totalComboPrice;
  }
  return (combo.comboItems || []).reduce(
    (sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 0),
    0
  );
}

export const MIN_COMBO_QTY = 1;
export const MAX_COMBO_QTY = 99;

/** Kẹp số lượng combo về số nguyên 1..99; thiếu hoặc không hợp lệ = 1 (khớp BE). */
export function clampComboQty(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return MIN_COMBO_QTY;
  return Math.min(MAX_COMBO_QTY, Math.max(MIN_COMBO_QTY, Math.trunc(n)));
}

/** Nhóm props điều khiển số lượng combo, truyền xuống panel phụ kiện. */
export interface ComboQuantityControl {
  quantities: Record<string, number>;
  onSet: (comboId: number, qty: number) => void;
  onUpdate: (comboId: number, delta: number) => void;
  /** "Dùng cho", chế độ tự điền và ghi đè từng món */
  advanced: ComboSettingsControl;
  /** Lượt tính gần nhất bị lỗi nên số tiền đang có không còn đúng */
  calcFailed: boolean;
}

/**
 * Phân loại combo phụ kiện dựa trên trường `applyFor`, `description` trong CSDL
 * hoặc fallback tên/mã
 */
export function detectComboCategory(combo: AccessoryCombo): 'frame' | 'sash' | 'opening' {
  const applyFor = (combo.applyFor || '').toLowerCase().trim();
  if (applyFor === 'khung' || applyFor === 'frame') return 'frame';
  if (applyFor === 'canh' || applyFor === 'sash') return 'sash';
  if (applyFor === 'huong_mo' || applyFor === 'opening' || applyFor === 'direction') return 'opening';

  const desc = (combo.description || '').toUpperCase();
  if (desc.includes('DANH_CHO:FRAME')) return 'frame';
  if (desc.includes('DANH_CHO:SASH')) return 'sash';
  if (desc.includes('DANH_CHO:DIRECTION') || desc.includes('HUONG_MO')) return 'opening';

  // Fallback nếu applyFor & description rỗng
  const c = (combo.code || '').toLowerCase();
  const n = (combo.name || '').toLowerCase();

  // Khung
  if (
    n.includes('khung') ||
    n.includes('vách') ||
    c.startsWith('kb_') ||
    c.includes('_kb') ||
    c.includes('er70-er66-kb')
  ) {
    return 'frame';
  }

  // Cánh
  if (
    n.includes('cánh') ||
    n.includes('canh') ||
    c.startsWith('c_') ||
    c.includes('ke_canh') ||
    c.includes('ke cánh')
  ) {
    return 'sash';
  }

  // Hướng mở & Phụ kiện vận hành
  if (
    n.includes('bản lề') ||
    n.includes('ban le') ||
    n.includes('khóa') ||
    n.includes('khoa') ||
    n.includes('chốt') ||
    n.includes('tay nắm') ||
    n.includes('tay nam') ||
    n.includes('lùa') ||
    n.includes('quay') ||
    n.includes('xếp') ||
    n.includes('hướng') ||
    c.startsWith('bl_') ||
    c.startsWith('kh_')
  ) {
    return 'opening';
  }

  return 'frame';
}

/**
 * Xác định thương hiệu của combo dựa trên CSDL:
 * 1. combo.brandId đối chiếu bảng brands
 * 2. comboItems[].brandName hoặc brandId
 * 3. Tìm kiếm tên thương hiệu từ CSDL trong mã/tên combo
 */
export function detectComboBrand(combo: AccessoryCombo, brands: Brand[] = []): string {
  // 0. Kiểm tra trực tiếp object brand trả kèm từ Backend
  if (combo.brand?.name) {
    return combo.brand.name.trim();
  }

  // 1. Kiểm tra trực tiếp brandId từ CSDL
  if (combo.brandId) {
    const matched = brands.find((b) => b.id === combo.brandId);
    if (matched?.name) return matched.name.trim();
  }

  // 2. Kiểm tra comboItems
  if (combo.comboItems && Array.isArray(combo.comboItems)) {
    for (const item of combo.comboItems) {
      if (item.brandName) return item.brandName.trim();
      if (item.brandId) {
        const matched = brands.find((b) => b.id === item.brandId);
        if (matched?.name) return matched.name.trim();
      }
    }
  }

  // 3. Quét khớp với danh sách thương hiệu động từ CSDL
  const text = `${combo.code || ''} ${combo.name || ''}`.toUpperCase();
  for (const b of brands) {
    if (b.name && b.name.length >= 2 && text.includes(b.name.toUpperCase())) {
      return b.name.trim();
    }
  }

  return 'Khác';
}
