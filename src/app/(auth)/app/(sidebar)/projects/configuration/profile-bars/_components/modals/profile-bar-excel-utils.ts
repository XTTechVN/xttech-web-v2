import type {
  Brand,
  DoorSeries,
  ProfileBar,
  ProfileBarExcelItemData,
  ProfileBarExcelPreviewRow,
  ExcelRowAction,
  ProfileBarBulkUpsertItem,
} from '@/types';
import { PROFILE_PRICING_MODE_MAP } from '@/config';

// Lặp lại quy tắc `normalize_pricing_config` của backend: sửa ô khác không được làm mất lỗi giá còn đúng
function pricingErrors({ pricingMode, overrideUnitPrice }: ProfileBarExcelItemData): string[] {
  const mode = pricingMode ?? 'by_weight';
  if (!(mode in PROFILE_PRICING_MODE_MAP)) return [`Cách tính giá không hợp lệ: '${mode}'`];
  if (overrideUnitPrice != null && overrideUnitPrice < 0) return ['Đơn giá cố định không được âm'];
  if (mode !== 'by_weight' && !(Math.round(overrideUnitPrice ?? 0) > 0)) return ['Cách tính giá cố định bắt buộc nhập đơn giá lớn hơn 0'];
  return [];
}

/** Dòng trống khi thêm trực tiếp trên bảng */
export const buildBlankBarData = (brandId: number | null, seriesId: number | null): ProfileBarExcelItemData => ({
  code: '',
  name: '',
  brandId,
  seriesId,
  barType: 'FRAME',
  weightPerM: 1.2,
  barLengthMm: 6000,
  pricingMode: 'by_weight',
  overrideUnitPrice: null,
  sectionHeightMm: 55,
  deductSashMm: 0,
  deductBeadMm: 0,
  deductGlassMm: 0,
  deductMullionMm: 0,
  sectionLibraryId: null,
  isActive: true,
});

export const toBulkUpsertItem = ({ existingId, data }: ProfileBarExcelPreviewRow): ProfileBarBulkUpsertItem => ({
  existingId,
  brandId: Number(data.brandId),
  seriesId: Number(data.seriesId),
  code: data.code.trim(),
  name: data.name.trim(),
  barType: data.barType,
  weightPerM: Number(data.weightPerM) || 0,
  barLengthMm: Number(data.barLengthMm) || 6000,
  pricingMode: data.pricingMode,
  overrideUnitPrice: data.overrideUnitPrice,
  sectionHeightMm: Number(data.sectionHeightMm) || 0,
  deductSashMm: Number(data.deductSashMm) || 0,
  deductBeadMm: Number(data.deductBeadMm) || 0,
  deductGlassMm: Number(data.deductGlassMm) || 0,
  deductMullionMm: Number(data.deductMullionMm) || 0,
  sectionLibraryId: data.sectionLibraryId ? Number(data.sectionLibraryId) : null,
  isActive: data.isActive,
});

export function validateAndClassifyBarRow(
  data: ProfileBarExcelItemData,
  rowIndex: number,
  brands: Brand[],
  seriesList: DoorSeries[],
  existingBars: ProfileBar[],
  fallbackOldData?: ProfileBarExcelItemData | null,
): ProfileBarExcelPreviewRow {
  const errors: string[] = [];
  const code = (data.code || '').trim();
  const name = (data.name || '').trim();
  if (!code) errors.push('Thiếu mã thanh');
  if (!name) errors.push('Thiếu tên thanh');

  const brand = brands.find((b) => b.id === Number(data.brandId));
  if (!brand) errors.push('Chưa chọn hãng nhôm hợp lệ');

  const series = seriesList.find((s) => s.id === Number(data.seriesId));
  if (!series || (brand && series.brandId !== brand.id)) {
    errors.push('Hệ nhôm không thuộc hãng đã chọn');
  }
  // Thanh giá cố định không cần tỷ trọng để tính tiền
  if ((data.pricingMode ?? 'by_weight') === 'by_weight' && (!data.weightPerM || Number(data.weightPerM) <= 0)) errors.push('Tỷ trọng phải > 0');
  errors.push(...pricingErrors(data));

  const matched = code && series ? existingBars.find((eb) => eb.seriesId === series.id && eb.code.trim().toUpperCase() === code.toUpperCase()) : null;

  const oldData: ProfileBarExcelItemData | null = matched
    ? {
        code: matched.code,
        name: matched.name,
        brandId: matched.brandId ?? null,
        seriesId: matched.seriesId,
        barType: matched.barType,
        weightPerM: matched.weightPerM,
        barLengthMm: matched.barLengthMm ?? 6000,
        pricingMode: matched.pricingMode,
        overrideUnitPrice: matched.overrideUnitPrice,
        sectionHeightMm: matched.sectionHeightMm ?? 0,
        deductSashMm: matched.deductSashMm ?? 0,
        deductBeadMm: matched.deductBeadMm ?? 0,
        deductGlassMm: matched.deductGlassMm ?? 0,
        deductMullionMm: matched.deductMullionMm ?? 0,
        sectionLibraryId: matched.sectionLibraryId ?? null,
        isActive: matched.isActive !== false,
      }
    : (fallbackOldData ?? null);

  const action: ExcelRowAction = errors.length > 0 ? 'ERROR' : matched ? 'UPDATE' : 'CREATE';

  return {
    rowIndex,
    action,
    existingId: matched ? matched.id : null,
    data: {
      ...data,
      brandCode: brand?.code ?? data.brandCode,
      brandName: brand?.name ?? data.brandName,
      seriesCode: series?.code ?? data.seriesCode,
      seriesName: series?.name ?? data.seriesName,
    },
    oldData,
    errors,
    warnings: [],
  };
}
