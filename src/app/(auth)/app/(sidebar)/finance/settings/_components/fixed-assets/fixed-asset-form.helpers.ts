import { DECLINING_MIN_LIFE_MONTHS } from '@/config/finance-fixed-asset';
import type { FixedAssetCreate, FixedAssetScheduleDraft, FixedAssetUpdate } from '@/types';
import { isFirstDayOfMonth, isLastDayOfMonth } from '@/utils/finance';
import type { FixedAssetFormValues } from './fixed-asset-form.constants';

const toInt = (v: string): number | null => {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
};
const toId = (v: string): number | null => toInt(v);
const toText = (v: string): string | null => (v.trim() ? v.trim() : null);

export const getUsefulLife = (v: FixedAssetFormValues): number | null =>
  v.isDepreciable ? toInt(v.usefulLifeMonths) : null;

/** Tháng bắt đầu rơi giữa tháng (không phải mùng 1): tháng đầu tính theo số ngày */
export const startsMidMonth = (v: FixedAssetFormValues): boolean =>
  v.depreciationStartDate !== '' && !isFirstDayOfMonth(v.depreciationStartDate);

/**
 * Bản nháp để xem lịch dự kiến. Trả null khi form chưa đủ dữ liệu để tính
 * (nguyên giá, ngày bắt đầu, thời gian sử dụng; tài sản có sẵn thêm ngày chốt và số tháng còn lại).
 */
export function buildScheduleDraft(v: FixedAssetFormValues): FixedAssetScheduleDraft | null {
  const life = getUsefulLife(v);
  if (!v.isDepreciable || v.originalCost <= 0 || !v.inServiceDate || !v.depreciationStartDate) return null;
  if (life === null || life < 1 || life > 1200) return null;
  if (v.residualValue >= v.originalCost) return null;
  const isOpening = v.acquisitionType === 'opening';
  const remaining = toInt(v.openingRemainingMonths);
  if (isOpening && (!v.openingAsOf || remaining === null || remaining < 1)) return null;

  return {
    assetGroup: v.assetGroup,
    usageGroup: v.usageGroup,
    acquisitionType: v.acquisitionType,
    inServiceDate: v.inServiceDate,
    originalCost: v.originalCost,
    residualValue: v.residualValue,
    isDepreciable: true,
    usefulLifeMonths: life,
    depreciationMethod: v.depreciationMethod,
    // Tài sản không khấu hao (vd quyền sử dụng đất lâu dài) vẫn cần ngày gốc: lấy ngày đưa vào sử dụng
    depreciationStartDate: v.depreciationStartDate || v.inServiceDate,
    openingAccumulated: isOpening ? v.openingAccumulated : 0,
    openingAsOf: isOpening ? v.openingAsOf : null,
    openingRemainingMonths: isOpening ? remaining : null,
    taxCostLimit: v.taxCostLimit > 0 ? v.taxCostLimit : null,
  };
}

/** Kiểm tra nhanh phía giao diện; backend vẫn là chốt chặn. Trả thông báo lỗi đầu tiên hoặc null. */
export function validateFixedAssetForm(v: FixedAssetFormValues): string | null {
  if (!v.name.trim()) return 'Vui lòng nhập tên tài sản.';
  if (!v.inServiceDate) return 'Vui lòng chọn ngày đưa vào sử dụng.';
  if (v.originalCost <= 0) return 'Nguyên giá phải lớn hơn 0.';
  if (v.residualValue < 0 || v.residualValue >= v.originalCost) {
    return 'Giá trị thanh lý phải từ 0 và nhỏ hơn nguyên giá.';
  }
  if (v.isDepreciable) {
    if (!v.depreciationStartDate) return 'Vui lòng chọn ngày bắt đầu trích khấu hao.';
    const life = getUsefulLife(v);
    if (life === null || life < 1 || life > 1200) return 'Thời gian sử dụng phải từ 1 đến 1200 tháng.';
    if (v.depreciationMethod === 'declining_balance') {
      if (life < DECLINING_MIN_LIFE_MONTHS) {
        return `Số dư giảm dần chỉ áp dụng khi thời gian sử dụng từ ${DECLINING_MIN_LIFE_MONTHS} tháng.`;
      }
      if (!isFirstDayOfMonth(v.depreciationStartDate)) {
        return 'Số dư giảm dần phải bắt đầu trích từ ngày 1 của tháng.';
      }
    }
  }
  if (v.acquisitionType === 'opening') {
    if (!v.openingAsOf || !isLastDayOfMonth(v.openingAsOf)) return 'Ngày chốt số liệu phải là ngày cuối tháng.';
    if (v.openingAccumulated < 0 || v.openingAccumulated > v.originalCost - v.residualValue) {
      return 'Hao mòn lũy kế không được vượt nguyên giá trừ giá trị thanh lý.';
    }
    if (v.isDepreciable) {
      const remaining = toInt(v.openingRemainingMonths);
      if (remaining === null || remaining < 0) return 'Vui lòng nhập số tháng còn lại.';
    }
  }
  return null;
}

/** Trường thông tin và đơn vị chịu chi phí: luôn gửi được kể cả khi tài sản đã có khấu hao */
function buildInfoFields(v: FixedAssetFormValues): FixedAssetUpdate {
  return {
    name: v.name.trim(),
    description: toText(v.description),
    assetGroup: v.assetGroup,
    usageGroup: v.usageGroup,
    acquisitionDate: v.acquisitionDate || null,
    inServiceDate: v.inServiceDate,
    supplierId: toId(v.supplierId),
    serialNo: toText(v.serialNo),
    manufacturer: toText(v.manufacturer),
    location: toText(v.location),
    manufactureYear: toInt(v.manufactureYear),
    departmentId: toId(v.departmentId),
    projectId: toId(v.projectId),
    costItemId: toId(v.costItemId),
    expenseAccountId: toId(v.expenseAccountId),
    taxCostLimit: v.taxCostLimit > 0 ? v.taxCostLimit : null,
  };
}

/** Nhóm trường tài chính: chỉ sửa được khi tài sản chưa có khấu hao ghi sổ */
function buildFinancialFields(v: FixedAssetFormValues): FixedAssetUpdate {
  const isOpening = v.acquisitionType === 'opening';
  return {
    acquisitionType: v.acquisitionType,
    originalCost: v.originalCost,
    residualValue: v.residualValue,
    isDepreciable: v.isDepreciable,
    usefulLifeMonths: getUsefulLife(v),
    depreciationMethod: v.depreciationMethod,
    // Tài sản không khấu hao (vd quyền sử dụng đất lâu dài) vẫn cần ngày gốc: lấy ngày đưa vào sử dụng
    depreciationStartDate: v.depreciationStartDate || v.inServiceDate,
    openingAccumulated: isOpening ? v.openingAccumulated : 0,
    openingAsOf: isOpening ? v.openingAsOf : null,
    openingRemainingMonths: isOpening && v.isDepreciable ? toInt(v.openingRemainingMonths) : null,
  };
}

export function buildCreatePayload(v: FixedAssetFormValues): FixedAssetCreate {
  return {
    ...buildInfoFields(v),
    ...buildFinancialFields(v),
    code: toText(v.code),
  } as FixedAssetCreate;
}

/** Payload sửa: tài sản đã có khấu hao thì bỏ nhóm trường tài chính (dùng chức năng Điều chỉnh) */
export function buildUpdatePayload(v: FixedAssetFormValues, hasDepreciation: boolean): FixedAssetUpdate {
  const payload: FixedAssetUpdate = { ...buildInfoFields(v), code: toText(v.code) };
  if (hasDepreciation) {
    // Khóa theo F16: nhóm, bộ phận và TK chi phí không đổi giữa vòng đời
    delete payload.assetGroup;
    delete payload.usageGroup;
    delete payload.expenseAccountId;
    return payload;
  }
  return { ...payload, ...buildFinancialFields(v) };
}
