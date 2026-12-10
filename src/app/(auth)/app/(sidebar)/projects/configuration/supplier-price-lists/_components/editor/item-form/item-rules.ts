import type { SupplierPriceItem } from '@/types';

// Luật hợp lệ giữa loại mục / đơn vị / cách áp dụng / mức tối thiểu, chép đúng `_check_pricing_rules`
// của BE (`app/services/project/door/supplier_price_validation.py`). Một nguồn cho cả việc ẩn/khóa lựa chọn trên form
// và việc dọn trường không còn hợp lệ.

type RuleInput = Pick<SupplierPriceItem, 'kind' | 'unit' | 'xAxis' | 'yAxis' | 'variants' | 'applyMode'>;

const usesLinePerimeter = (item: Pick<SupplierPriceItem, 'xAxis' | 'yAxis'>) =>
  item.xAxis === 'line_perimeter' || item.yAxis === 'line_perimeter';

/** Khoản tự cộng: chỉ khoản phát sinh, không biến thể, không cần số mét hay kích thước ô */
export const canAutoApply = (item: RuleInput): boolean =>
  item.kind === 'surcharge' && item.variants.length === 0 && item.unit !== 'meter' && !usesLinePerimeter(item);

/** Nhóm loại trừ: chỉ khoản phát sinh người dùng chọn */
export const canExclusiveGroup = (item: RuleInput): boolean => item.kind === 'surcharge' && item.applyMode !== 'auto';

/** Số lượng tối thiểu: mục tính theo mét, hoặc sản phẩm cơ bản tính m² */
export const canMinBillableQty = (item: RuleInput): boolean =>
  item.unit === 'meter' || (item.kind === 'base' && item.unit === 'm2');

/** Số tiền tối thiểu một bộ: chỉ sản phẩm cơ bản */
export const canMinAmount = (item: RuleInput): boolean => item.kind === 'base';

export type ItemRuleFields = Pick<SupplierPriceItem, 'applyMode' | 'exclusiveGroup' | 'minBillableQty' | 'minAmount'>;

/**
 * Bốn trường vô hướng sau khi bỏ giá trị không còn hợp lệ với loại / đơn vị / trục / biến thể hiện tại.
 * KHÔNG đụng biến thể, trục, ô giá: lựa chọn xung đột với chúng được khóa trên form kèm gợi ý.
 * Chỉ gọi trong handler khi người dùng đổi một lựa chọn (qua `withItemRules`); không gọi lúc nạp hay lúc lưu,
 * để mở rồi lưu một bảng giá giữ nguyên object API.
 */
export function normalizeItemRules(item: RuleInput & ItemRuleFields): ItemRuleFields {
  const applyMode = item.applyMode === 'auto' && !canAutoApply(item) ? 'manual' : item.applyMode;
  const next = { ...item, applyMode };
  return {
    applyMode,
    exclusiveGroup: item.exclusiveGroup !== null && !canExclusiveGroup(next) ? null : item.exclusiveGroup,
    minBillableQty: item.minBillableQty !== null && !canMinBillableQty(next) ? null : item.minBillableQty,
    minAmount: item.minAmount !== null && !canMinAmount(next) ? null : item.minAmount,
  };
}

/** Bản vá của handler đổi lựa chọn: kèm bốn trường đã dọn theo luật trên */
export const withItemRules = (item: SupplierPriceItem, patch: Partial<SupplierPriceItem>): Partial<SupplierPriceItem> => ({
  ...patch,
  ...normalizeItemRules({ ...item, ...patch }),
});
