import { missingColorPriceMessage, PROFILE_PRICING_UNIT_SUFFIX_MAP, QUOTATION_BOM_UNIT_MAP } from '@/config';
import type { QuotationMaterialBreakdown, QuotationProfileCuttingItem, QuotationProfileStatItem } from '@/types';
import { downloadOrShareBlob } from '@/utils/file';
import { buildTableSheet, type SheetColumn } from '@/utils/glass-excel/table-sheet-builder';
import { packWorksheetsToXlsx } from '@/utils/glass-excel/xlsx-openxml-packager';
import { warehouseAvgCost } from './warehouse-cost';

interface MaterialAnalysisExcelInput {
  quotationCode: string;
  /** Mô tả phạm vi đang chọn, in ở đầu mỗi tab */
  scopeLabel: string;
  /** Phần phạm vi trong tên file */
  fileScope: string;
  breakdown: QuotationMaterialBreakdown;
  /** Số bộ cửa trong phạm vi đang xuất dùng màu chưa có giá/kg */
  missingColorPriceCount: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

type CuttingKey = readonly [string, number | null, number];

const cuttingKey = (profileCode: string, colorId: number | null | undefined, barLengthM: number): string =>
  JSON.stringify([profileCode, colorId ?? null, barLengthM] satisfies CuttingKey);

/**
 * Mỗi nhóm cắt (mã, màu, dài cây) là một dòng: số cây nguyên được tối ưu chung cho cả nhóm nên không chia được cho từng dòng nhỏ.
 * Dòng đại diện (nhiều đoạn cắt nhất) giữ tên, đơn giá, giá vốn kho; số đoạn, cân nặng, thành tiền cộng dồn cả nhóm.
 */
function mergeProfilesByCuttingGroup(profiles: QuotationProfileStatItem[]): QuotationProfileStatItem[] {
  const merged = new Map<string, QuotationProfileStatItem>();
  for (const item of profiles) {
    const key = cuttingKey(item.profileCode, item.colorId, item.barLengthM);
    const current = merged.get(key);
    if (!current) {
      merged.set(key, { ...item });
      continue;
    }
    const base = item.quantity > current.quantity ? { ...item } : current;
    base.quantity = current.quantity + item.quantity;
    base.weightKg = current.weightKg + item.weightKg;
    base.totalPrice = current.totalPrice + item.totalPrice;
    merged.set(key, base);
  }
  return Array.from(merged.values());
}

/** Số cây nguyên sau tối ưu cắt (BE tính sẵn); không có kết quả (mã giữ chỗ, ALU-EST) thì dùng số đoạn cắt như cũ */
function profileBarCounts(profiles: QuotationProfileStatItem[], cutting: QuotationProfileCuttingItem[]): number[] {
  const wholeBars = new Map(cutting.map((c) => [cuttingKey(c.profileCode, c.colorId, c.barLengthM), c.wholeBars]));
  return profiles.map((item) => wholeBars.get(cuttingKey(item.profileCode, item.colorId, item.barLengthM)) ?? item.quantity);
}

export async function exportMaterialAnalysisExcel({
  quotationCode,
  scopeLabel,
  fileScope,
  breakdown,
  missingColorPriceCount,
}: MaterialAnalysisExcelInput): Promise<void> {
  const metaRows = [[`Báo giá: ${quotationCode}`], [`Phạm vi: ${scopeLabel}`]];
  const stt: SheetColumn = { header: 'STT', width: 7, kind: 'center' };
  const unitPrice: SheetColumn = { header: 'Đơn giá (VNĐ)', width: 18, kind: 'money' };
  const amount: SheetColumn = { header: 'Thành tiền (VNĐ)', width: 20, kind: 'amount' };
  const profiles = mergeProfilesByCuttingGroup(breakdown.profiles);
  const profileBars = profileBarCounts(profiles, breakdown.cuttingSummary ?? []);
  const hasOversized = (breakdown.cuttingSummary ?? []).some((c) => c.hasOversized);
  // Dòng đầu phiếu được tô đậm, nằm trên cả tiêu đề
  const letterhead = missingColorPriceCount > 0 ? [`CẢNH BÁO: ${missingColorPriceMessage(missingColorPriceCount)} (tiền nhôm đang tính 0đ)`] : [];
  const profileLetterhead = hasOversized ? [...letterhead, 'Lưu ý: có đoạn cắt dài hơn cây nguyên, số cây có thể chưa đủ'] : letterhead;

  const sheets = [
    buildTableSheet({
      name: 'Thống kê Profile',
      title: 'THỐNG KÊ PROFILE',
      letterhead: profileLetterhead,
      metaRows,
      columns: [
        stt,
        { header: 'Mã profile', width: 22, kind: 'code' },
        { header: 'Màu sắc', width: 14, kind: 'text' },
        { header: 'Tên profile', width: 32, kind: 'text' },
        { header: 'Số lượng (cây)', width: 14, kind: 'quantity' },
        { header: 'Cân nặng (kg)', width: 16, kind: 'decimal' },
        { header: 'Đơn vị giá', width: 12, kind: 'center' },
        unitPrice,
        amount,
        { header: 'Giá vốn kho BQ (VNĐ)', width: 20, kind: 'money' },
        { header: 'Lệch giá vốn (%)', width: 16, kind: 'decimal' },
      ],
      body: profiles.map((item, idx) => [
        idx + 1,
        item.profileCode,
        item.colorName,
        item.profileName,
        profileBars[idx],
        round2(item.weightKg),
        PROFILE_PRICING_UNIT_SUFFIX_MAP[item.pricingMode],
        item.unitPrice,
        item.totalPrice,
        warehouseAvgCost(item),
        item.costVariancePct,
      ]),
      totalLabel: 'TỔNG CỘNG PROFILE:',
      totals: {
        4: profileBars.reduce((sum, bars) => sum + bars, 0),
        5: breakdown.totalProfileWeightKg,
        8: breakdown.totalProfileCost,
      },
    }),
    buildTableSheet({
      name: 'Thống kê Kính',
      title: 'THỐNG KÊ KÍNH',
      letterhead,
      metaRows,
      columns: [
        stt,
        { header: 'Loại kính', width: 38, kind: 'text' },
        { header: 'Rộng (mm)', width: 14, kind: 'quantity' },
        { header: 'Cao (mm)', width: 14, kind: 'quantity' },
        { header: 'Số lượng', width: 12, kind: 'quantity' },
        { header: 'Diện tích (m²)', width: 16, kind: 'decimal' },
        { ...unitPrice, header: 'Đơn giá (đ/m²)' },
        amount,
      ],
      body: breakdown.glasses.map((item, idx) => [
        idx + 1,
        item.glassName,
        item.widthMm,
        item.heightMm,
        item.quantity,
        item.areaM2,
        item.unitPrice,
        item.totalPrice,
      ]),
      totalLabel: 'TỔNG CỘNG KÍNH:',
      totals: { 4: breakdown.totalGlassQuantity, 5: breakdown.totalGlassAreaM2, 7: breakdown.totalGlassCost },
    }),
    buildTableSheet({
      name: 'Roan, VT phụ, Phụ kiện',
      title: 'ROAN, VẬT TƯ PHỤ & PHỤ KIỆN',
      letterhead,
      metaRows,
      columns: [
        stt,
        { header: 'Mã vật tư', width: 24, kind: 'code' },
        { header: 'Tên vật tư', width: 46, kind: 'text' },
        { header: 'Đơn vị tính', width: 13, kind: 'center' },
        { header: 'Số lượng', width: 12, kind: 'quantity' },
        unitPrice,
        amount,
      ],
      body: breakdown.auxiliaries.map((item, idx) => [
        idx + 1,
        item.code,
        item.name,
        QUOTATION_BOM_UNIT_MAP[item.unit] || item.unit,
        item.quantity,
        item.unitPrice,
        item.totalPrice,
      ]),
      totalLabel: 'TỔNG VẬT TƯ & PHỤ KIỆN:',
      totals: { 6: breakdown.totalAuxiliaryCost },
    }),
  ];

  const safeName = `vat-tu_${quotationCode}_${fileScope}`.replace(/[\\/:*?"<>|\s]+/g, '-');
  const bytes = packWorksheetsToXlsx(sheets, []);
  await downloadOrShareBlob(new Uint8Array(bytes).buffer, `${safeName}.xlsx`);
}
