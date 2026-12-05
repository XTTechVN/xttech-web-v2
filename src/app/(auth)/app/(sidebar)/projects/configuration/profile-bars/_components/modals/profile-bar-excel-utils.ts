import type {
  Brand,
  DoorSeries,
  ProfileBar,
  ProfileBarExcelItemData,
  ProfileBarExcelPreviewRow,
  ExcelRowAction,
} from '@/types';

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
  if (!data.weightPerM || Number(data.weightPerM) <= 0) errors.push('Tỷ trọng phải > 0');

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
