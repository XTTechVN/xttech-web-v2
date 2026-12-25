import type {
  BrandKey,
  BrandPricingConfig,
  BrandPricingSummary,
  ProjectQuotationPreviewRequest,
  ProjectQuotationPreviewResponse,
  QuotationDoorItemSnapshot,
} from '@/types';

/** Khóa nhóm cửa chưa gán hãng và cửa nhà cung cấp */
export const NO_BRAND_KEY: BrandKey = 'none';

/** Tab tổng hợp trong cấu thành giá theo hãng */
export const BRAND_TOTAL_TAB = 'total';

/** Mẫu cấu hình cho hãng chưa có cấu hình riêng: lấy từ cấp báo giá nhưng chi phí khác về 0 (khớp BE) */
export const buildNewBrandConfig = (config: ProjectQuotationPreviewRequest): BrandPricingConfig => ({
  ...pickBrandConfig(config),
  otherCost: 0,
  otherSellingPrice: undefined,
});

/** Các trường cấu hình giá được nhập riêng cho từng hãng (khớp BrandPricingConfig của BE) */
export const BRAND_CONFIG_KEYS = [
  'laborCalcUnit',
  'laborProductionRate',
  'laborInstallRate',
  'laborCleanRate',
  'otherCost',
  'otherSellingPrice',
  'managementRatePercent',
  'pricingMode',
  'markupPercent',
  'marginPercent',
  'discountPercent',
  'vatPercent',
  'usePriceRules',
  'accessoryPriceThreshold',
  'accessoryMultiplierBelow',
  'accessoryMultiplierAbove',
  'supplierMultiplier',
] as const satisfies readonly (keyof BrandPricingConfig)[];

/** Lấy phần cấu hình theo hãng từ cấu hình cấp báo giá (dùng làm mẫu cho hãng chưa chỉnh riêng) */
export const pickBrandConfig = (config: ProjectQuotationPreviewRequest): BrandPricingConfig => {
  const picked: BrandPricingConfig = {};
  for (const key of BRAND_CONFIG_KEYS) {
    const value = config[key];
    if (value !== undefined) Object.assign(picked, { [key]: value });
  }
  return picked;
};

/** Cửa nhà cung cấp và cửa chưa gán hãng luôn thuộc nhóm 'none' (khớp BE) */
export const getItemBrandKey = (item: QuotationDoorItemSnapshot): BrandKey =>
  item.fulfillmentType === 'outsourced' || item.brandId == null ? NO_BRAND_KEY : String(item.brandId);

/** Dựng kết quả cùng dạng kết quả tính thử toàn báo giá cho riêng một hãng, để dùng lại panel kết quả */
export const brandSummaryToResult = (
  summary: BrandPricingSummary,
  whole: ProjectQuotationPreviewResponse,
): ProjectQuotationPreviewResponse => {
  const items = whole.items.filter((item) => getItemBrandKey(item) === summary.brandKey);
  const positionIds = new Set(items.map((item) => item.positionId));
  const missingDoors = whole.missingColorPriceDoors.filter((door) => positionIds.has(door.positionId));
  return {
    items,
    totalPositions: summary.positionCount,
    totalAreaM2: summary.totalAreaM2,
    totalAluminumKg: summary.totalAluminumKg,
    materialCost: summary.materialCost,
    laborCost: summary.laborCost,
    aluminumWasteCost: summary.aluminumWasteCost,
    otherCost: summary.otherCost,
    otherSellingPrice: summary.otherSellingPrice,
    workshopPrice: summary.workshopPrice,
    subtotalSellingPrice: summary.subtotalSellingPrice,
    discountAmount: summary.discountAmount,
    totalAmountBeforeVat: summary.totalAmountBeforeVat,
    totalProfit: summary.totalProfit,
    effectiveMarginPercent: summary.effectiveMarginPercent,
    vatAmount: summary.vatAmount,
    totalAmount: summary.totalAmount,
    warningFlags: summary.warningFlags,
    isLoss: summary.isLoss,
    brandSummaries: [],
    isDetailLocked: whole.isDetailLocked,
    missingColorPriceDoorsCount: missingDoors.length,
    missingColorPriceDoors: missingDoors,
  };
};
