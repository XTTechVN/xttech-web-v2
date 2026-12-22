// Thanh profile / phụ kiện khai ở hai tab khai mới của file Excel phiếu nhập: đối chiếu danh mục, kiểm tra, rồi tạo vào thư viện danh mục.
// Kiểm tra theo đúng quy tắc của form tạo trên web và file Excel cấu hình; tạo bằng đúng API của hai form đó.
import type { QueryClient } from '@tanstack/react-query';
import { createAccessory, createProfileBar, getAccessoryCategories, getBrands, getDoorSeriesList } from '@/actions';
import { PROFILE_PRICING_MODE_OPTIONS } from '@/config';
import { BAR_TYPE_OPTIONS } from '@/components/profile-bar-form';
import type { AccessoryCategory, AccessoryCreate, Brand, DoorSeries, ProfileBarCreate, ProfilePricingMode } from '@/types';
import { getErrorMessage } from '@/utils/error';
import { toBackendUnit } from '../utils/unit-mapping';
import type { NewAccessoryDraft, NewProfileDraft, TemplateMeta } from '../utils/receipt-excel-xml';

const STALE = 60_000;
const DEFAULT_BAR_LENGTH_MM = 6000;

export interface CatalogMeta {
  brands: Brand[];
  series: DoorSeries[];
  accessoryBrands: Brand[];
  categories: AccessoryCategory[];
}

/** Hãng, hệ nhôm, danh mục hiện có (dùng cho ô thả xuống của file mẫu và để đối chiếu khi đọc file) */
export async function loadCatalogMeta(queryClient: QueryClient): Promise<CatalogMeta> {
  const [brands, series, accessoryBrands, categories] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: ['brands', 'aluminum'],
      queryFn: async () => (await getBrands({ offset: 0, limit: 9999, brandType: 'aluminum' })).items,
      staleTime: STALE,
    }),
    queryClient.fetchQuery({
      queryKey: ['receipt', 'door-series', 'all'],
      queryFn: async () => (await getDoorSeriesList({ offset: 0, limit: 9999 })).items,
      staleTime: STALE,
    }),
    queryClient.fetchQuery({
      queryKey: ['brands', 'accessory'],
      queryFn: async () => {
        const res = await getBrands({ limit: 9999, offset: 0, allowDeleted: false, brandType: 'accessory' });
        if (res.items?.length) return res.items;
        return (await getBrands({ limit: 9999, offset: 0, allowDeleted: false })).items || [];
      },
      staleTime: STALE,
    }),
    queryClient.fetchQuery({
      queryKey: ['accessory-categories'],
      queryFn: async () => (await getAccessoryCategories({ limit: 9999, offset: 0, allowDeleted: false })).items,
      staleTime: STALE,
    }),
  ]);
  return { brands, series, accessoryBrands, categories };
}

export function toTemplateMeta(meta: CatalogMeta): TemplateMeta {
  const brandCode = new Map(meta.brands.map((b) => [b.id, b.code]));
  return {
    brands: meta.brands.map((b) => ({ code: b.code, name: b.name })),
    series: meta.series.flatMap((s) => {
      const code = brandCode.get(s.brandId);
      return code ? [{ code: s.code, name: s.name, brandCode: code }] : [];
    }),
    accessoryBrands: meta.accessoryBrands.map((b) => ({ code: b.code, name: b.name })),
    categories: meta.categories.map((c) => ({ code: c.code, name: c.name })),
    barTypes: BAR_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    pricingModes: PROFILE_PRICING_MODE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
  };
}

export interface PlannedProfile {
  row: number;
  code: string;
  payload: ProfileBarCreate;
}
export interface PlannedAccessory {
  row: number;
  code: string;
  payload: AccessoryCreate;
}
export interface NewItemsPlan {
  profiles: PlannedProfile[];
  accessories: PlannedAccessory[];
  /** Dòng khai bị bỏ vì sai dữ liệu, kèm lý do để báo người dùng */
  problems: string[];
  /** Mã đã có sẵn trong thư viện nên không tạo lại, chỉ nối vào dòng phiếu */
  reused: string[];
  /** Dòng khai nhưng sheet phiếu không dùng tới (không tạo) */
  unused: number;
}

const fold = (text: string) => text.trim().toLowerCase();
const same = (a: string, b: string) => fold(a) === fold(b);

function toNumber(text: string): number | null {
  const clean = text.replace(/\s+/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!clean) return null;
  const value = Number(clean);
  return Number.isFinite(value) ? value : null;
}

interface PlanInput {
  profiles: NewProfileDraft[];
  accessories: NewAccessoryDraft[];
  /** Mã (viết hoa) mà các dòng sheet phiếu thật sự dùng; chỉ những mã này mới được tạo */
  usedCodes: Set<string>;
  meta: CatalogMeta;
  /** Mã đã có trong thư viện (khớp theo mã) */
  isInLibrary: (code: string) => boolean;
}

export function planNewItems({ profiles, accessories, usedCodes, meta, isInLibrary }: PlanInput): NewItemsPlan {
  const plan: NewItemsPlan = { profiles: [], accessories: [], problems: [], reused: [], unused: 0 };
  const seen = new Set<string>();

  profiles.forEach((d) => {
    const key = d.code.toUpperCase();
    if (!usedCodes.has(key)) {
      plan.unused += 1;
      return;
    }
    const where = `Them_Profile dòng ${d.row} (${d.code})`;
    if (isInLibrary(d.code)) {
      plan.reused.push(d.code);
      return;
    }
    if (seen.has(key)) return void plan.problems.push(`${where}: mã khai trùng`);
    const errors: string[] = [];
    if (!d.name) errors.push('thiếu tên');
    const brand = meta.brands.find((b) => same(b.name, d.brand) || same(b.code, d.brand));
    if (!brand) errors.push('chưa chọn hãng nhôm hợp lệ');
    const series = brand && meta.series.find((s) => s.brandId === brand.id && (same(s.name, d.series) || same(s.code, d.series)));
    if (brand && !series) errors.push('hệ nhôm không thuộc hãng đã chọn');
    const barType = d.barType ? BAR_TYPE_OPTIONS.find((o) => same(o.label, d.barType) || same(o.value, d.barType)) : { value: 'FRAME' };
    if (!barType) errors.push('loại thanh không hợp lệ');
    const weightPerM = toNumber(d.weightPerM);
    if (!(weightPerM && weightPerM > 0)) errors.push('thiếu trọng lượng kg/m');
    const sectionHeightMm = toNumber(d.sectionHeightMm);
    if (!(sectionHeightMm && sectionHeightMm > 0)) errors.push('thiếu chiều cao tiết diện');
    const mode = d.pricingMode ? PROFILE_PRICING_MODE_OPTIONS.find((o) => same(o.label, d.pricingMode) || same(o.value, d.pricingMode)) : { value: 'by_weight' as ProfilePricingMode };
    if (!mode) errors.push('cách tính giá không hợp lệ');
    const price = toNumber(d.overrideUnitPrice);
    if (mode && mode.value !== 'by_weight' && !(price && price > 0)) errors.push('cách tính giá cố định cần đơn giá lớn hơn 0');
    if (errors.length > 0 || !brand || !series || !barType || !mode) {
      plan.problems.push(`${where}: ${errors.join(', ')}`);
      return;
    }
    seen.add(key);
    plan.profiles.push({
      row: d.row,
      code: d.code,
      payload: {
        brandId: brand.id,
        seriesId: series.id,
        code: d.code,
        name: d.name,
        barType: barType.value,
        weightPerM: weightPerM ?? 0,
        sectionHeightMm: sectionHeightMm ?? 0,
        barLengthMm: toNumber(d.barLengthMm) || DEFAULT_BAR_LENGTH_MM,
        pricingMode: mode.value as ProfilePricingMode,
        overrideUnitPrice: mode.value === 'by_weight' ? null : Math.round(price ?? 0),
        deductSashMm: toNumber(d.deductSashMm) ?? 0,
        deductBeadMm: toNumber(d.deductBeadMm) ?? 0,
        deductGlassMm: toNumber(d.deductGlassMm) ?? 0,
        deductMullionMm: toNumber(d.deductMullionMm) ?? 0,
        isActive: true,
      },
    });
  });

  accessories.forEach((d) => {
    const key = d.code.toUpperCase();
    if (!usedCodes.has(key)) {
      plan.unused += 1;
      return;
    }
    const where = `Them_PhuKien dòng ${d.row} (${d.code})`;
    if (isInLibrary(d.code)) {
      plan.reused.push(d.code);
      return;
    }
    if (seen.has(key)) return void plan.problems.push(`${where}: mã khai trùng`);
    const errors: string[] = [];
    if (!d.name) errors.push('thiếu tên');
    const brand = meta.accessoryBrands.find((b) => same(b.name, d.brand) || same(b.code, d.brand));
    if (!brand) errors.push('chưa chọn hãng hợp lệ');
    const category = d.category ? meta.categories.find((c) => same(c.name, d.category) || same(c.code, d.category)) : undefined;
    if (d.category && !category) errors.push('danh mục không hợp lệ');
    if (errors.length > 0 || !brand) {
      plan.problems.push(`${where}: ${errors.join(', ')}`);
      return;
    }
    seen.add(key);
    plan.accessories.push({
      row: d.row,
      code: d.code,
      payload: {
        brandId: brand.id,
        categoryId: category?.id,
        code: d.code,
        name: d.name,
        specification: d.specification || undefined,
        unit: toBackendUnit(d.unit || 'pcs'),
        color: d.color || undefined,
        costPrice: Math.round(toNumber(d.costPrice) ?? 0),
        isActive: true,
      },
    });
  });
  return plan;
}

export interface CreateResult {
  created: number;
  failed: string[];
}

/** Tạo lần lượt từng mục (số lượng nhỏ); mục lỗi được ghi lại và bỏ qua, mục khác vẫn tạo tiếp */
export async function createNewItems(plan: NewItemsPlan, queryClient: QueryClient): Promise<CreateResult> {
  const result: CreateResult = { created: 0, failed: [] };
  for (const p of plan.profiles) {
    try {
      await createProfileBar(p.payload);
      result.created += 1;
    } catch (error) {
      result.failed.push(`${p.code}: ${getErrorMessage(error, 'không tạo được')}`);
    }
  }
  for (const a of plan.accessories) {
    try {
      await createAccessory({ data: a.payload });
      result.created += 1;
    } catch (error) {
      result.failed.push(`${a.code}: ${getErrorMessage(error, 'không tạo được')}`);
    }
  }
  ['profile-bars', 'accessories', 'accessories-list', 'accessory-combos', 'all-accessories-dropdown'].forEach((key) =>
    queryClient.invalidateQueries({ queryKey: [key] }),
  );
  return result;
}
