// Lựa chọn thư viện trên phiếu nhập và phần dữ liệu một dòng nhận được khi chọn
import type { SelectOption } from '@/components-remake/select';
import type { TemplateLibrary } from '../utils/receipt-excel-builder';
import type { ReceiptCatalog, ReceiptCatalogColor, ReceiptCatalogProfile, WarehouseItem } from '@/types';
import { accessoryToCandidate, normalizeWarehouseCode, profileToCandidate } from '../utils/library-candidates';
import { itemPatch, type FormRow, type KgSpec, type LibraryLink } from './receipt-rows';

export interface ReceiptLibrary {
  /** Mục thư viện nối sau danh sách vật tư trong kho ở ô tìm */
  options: SelectOption[];
  pick: (value: string) => Partial<FormRow> | null;
  colorOptions: (profileBarId: number) => SelectOption[];
  pickColor: (profileBarId: number, colorId: number) => Partial<FormRow> | null;
  /** null nếu dòng không phải thanh profile đủ kg/m và chiều dài cây */
  kgSpec: (row: FormRow) => KgSpec | null;
  /** Nội dung thư viện để ghi vào file Excel mẫu của phiếu nhập */
  sheet: TemplateLibrary;
  /** Khớp một dòng file Excel (mã, màu) với mục thư viện; không khớp thì null */
  byCode: (code: string, colorText?: string | null) => Partial<FormRow> | null;
}

const fold = (text: string) => text.trim().toLowerCase();

export const toLibraryValue = (link: LibraryLink) =>
  link.kind === 'profile' ? `profile:${link.profileBarId}` : `accessory:${link.accessoryId}`;

export function buildReceiptLibrary(catalog: ReceiptCatalog, items: WarehouseItem[]): ReceiptLibrary {
  const profiles = new Map(catalog.profiles.map((p) => [p.profileBarId, p]));
  const colorsOf = (p: ReceiptCatalogProfile) => catalog.colors.filter((c) => c.brandKey === p.brandKey);
  const brandsWithColor = new Set(catalog.colors.map((c) => c.brandKey));
  const stockCodes = new Set(items.map((i) => normalizeWarehouseCode(i.itemCode)));
  // Phụ kiện đã có trong kho thì chọn ở phần vật tư kho. Giữ nguyên chữ hoa thường của mã danh mục
  // vì kiểm tra thiếu hụt đối chiếu theo đúng mã ghi trong thiết kế cửa.
  const accessories = new Map(
    catalog.accessories
      .map((a) => {
        const candidate = accessoryToCandidate({ ...a, id: a.accessoryId });
        return [a.accessoryId, { ...candidate, code: a.code.trim() || candidate.code }] as const;
      })
      .filter(([, c]) => !stockCodes.has(normalizeWarehouseCode(c.code))),
  );

  const profilePatch = (profile: ReceiptCatalogProfile, color?: ReceiptCatalogColor): Partial<FormRow> => {
    const candidate = profileToCandidate(
      { ...profile, id: profile.profileBarId },
      profile.brandName ? { name: profile.brandName } : null,
      color ? { ...color, id: color.colorId } : null,
    );
    const colorRequired = brandsWithColor.has(profile.brandKey);
    const library: LibraryLink = { kind: 'profile', profileBarId: profile.profileBarId, colorId: color?.colorId, colorRequired };

    // Thanh + màu đã có trong kho thì dùng vật tư đó để lấy giá vốn thật; hãng có màu mà chưa chọn thì chưa khớp
    const stocked =
      colorRequired && !color
        ? undefined
        : catalog.stocked.find(
            (s) =>
              s.brandKey === profile.brandKey &&
              s.profileCode.toLowerCase() === profile.code.toLowerCase() &&
              s.colorKey === (color?.colorKey ?? null),
          );
    const item = stocked && items.find((i) => i.id === stocked.itemId);
    if (item)
      return {
        ...itemPatch(item),
        colorName: item.colorName || color?.name || '',
        unitPrice: item.costPrice > 0 ? item.costPrice : candidate.costPrice,
        library,
      };

    return {
      itemId: undefined,
      itemCode: candidate.code,
      itemName: candidate.name,
      itemType: 'profile',
      profileBarId: profile.profileBarId,
      unit: candidate.unit,
      colorId: color?.colorId,
      colorName: color?.name ?? '',
      unitPrice: candidate.costPrice,
      manual: false,
      library,
    };
  };

  const options: SelectOption[] = [
    ...catalog.profiles.map((p) => ({
      value: toLibraryValue({ kind: 'profile', profileBarId: p.profileBarId, colorRequired: false }),
      label: p.name,
      hint: `${p.code} · Thư viện · ${p.brandName}${brandsWithColor.has(p.brandKey) ? ' · chọn màu' : ''}`,
    })),
    ...Array.from(accessories, ([accessoryId, c]) => ({
      value: toLibraryValue({ kind: 'accessory', accessoryId }),
      label: c.name,
      hint: `${c.code} · Thư viện · phụ kiện`,
    })),
  ];

  // Vật tư kho có thể trỏ tới id thanh khác với id trong danh mục (bản sao / bản gốc): tra thêm theo `stocked`
  // Máy chủ chỉ quy đổi được khi dòng (hoặc vật tư kho) có liên kết thanh profile
  const profileOfRow = (row: FormRow) => {
    if (!row.profileBarId || (row.itemType && row.itemType !== 'profile')) return undefined;
    const direct = profiles.get(row.profileBarId);
    if (direct || !row.itemId) return direct;
    const s = catalog.stocked.find((x) => x.itemId === row.itemId);
    return s && catalog.profiles.find((p) => p.brandKey === s.brandKey && p.code.toLowerCase() === s.profileCode.toLowerCase());
  };

  // Mã thanh profile (không kèm màu) và mã phụ kiện -> mục thư viện; mã trùng giữa các hãng lấy mục đầu tiên
  const profileByCode = new Map<string, ReceiptCatalogProfile>();
  catalog.profiles.forEach((p) => {
    const key = normalizeWarehouseCode(p.code);
    if (!profileByCode.has(key)) profileByCode.set(key, p);
  });
  const accessoryByCode = new Map<string, number>();
  accessories.forEach((c, id) => {
    const key = normalizeWarehouseCode(c.code);
    if (!accessoryByCode.has(key)) accessoryByCode.set(key, id);
  });

  const pickValue = (value: string): Partial<FormRow> | null => {
    const [kind, rawId] = value.split(':');
    const id = Number(rawId);
    if (kind === 'profile') {
      const profile = profiles.get(id);
      return profile ? profilePatch(profile) : null;
    }
    const c = accessories.get(id);
    if (!c) return null;
    return {
      itemId: undefined,
      itemCode: c.code,
      itemName: c.name,
      itemType: 'accessory',
      profileBarId: undefined,
      unit: c.unit,
      colorId: undefined,
      colorName: '',
      unitPrice: c.costPrice,
      manual: false,
      library: { kind: 'accessory', accessoryId: id },
    };
  };

  const sheetRows: TemplateLibrary['rows'] = [
    ...Array.from(profileByCode.values()).flatMap((p) => {
      const patch = profilePatch(p);
      // Thanh đã có vật tư trong kho (không màu) thì đã nằm ở phần vật tư kho
      if (patch.itemId) return [];
      return [
        {
          code: patch.itemCode ?? p.code,
          name: patch.itemName ?? p.name,
          unit: patch.unit ?? 'Cây',
          costPrice: Number(patch.unitPrice) || 0,
          group: 'profile' as const,
          sub: p.brandName || 'Khác',
          weightPerM: p.weightPerM,
          barLengthMm: p.barLengthMm,
          pricingMode: p.pricingMode ?? 'by_weight',
        },
      ];
    }),
    ...Array.from(accessories, ([, c]) => ({ code: c.code, name: c.name, unit: c.unit, costPrice: c.costPrice, group: 'accessory' as const, sub: 'Phụ kiện' })),
  ];
  const colorNames = Array.from(new Set(catalog.colors.map((c) => c.name.trim()).filter(Boolean)));
  const brandNames = new Map(catalog.profiles.map((p) => [p.brandKey, p.brandName || 'Khác']));
  const brandColors = Array.from(brandNames, ([brandKey, brand]) => ({
    brand,
    colors: catalog.colors.filter((c) => c.brandKey === brandKey && c.name.trim()).map((c) => c.name.trim()),
    prices: catalog.colors.filter((c) => c.brandKey === brandKey && c.name.trim()).map((c) => c.pricePerKg || 0),
  })).filter((b) => b.colors.length > 0);

  return {
    options,
    sheet: { rows: sheetRows, colorNames, brandColors },
    byCode: (code, colorText) => {
      const key = normalizeWarehouseCode(code);
      const profile = profileByCode.get(key);
      if (profile) {
        const wanted = fold(colorText ?? '');
        const color = wanted ? colorsOf(profile).find((c) => fold(c.name) === wanted || fold(c.code) === wanted) : undefined;
        return profilePatch(profile, color);
      }
      const accessoryId = accessoryByCode.get(key);
      return accessoryId === undefined ? null : pickValue(`accessory:${accessoryId}`);
    },
    kgSpec: (row) => {
      const p = profileOfRow(row);
      return p && p.weightPerM > 0 && p.barLengthMm > 0 ? { weightPerM: p.weightPerM, barLengthMm: p.barLengthMm } : null;
    },
    pick: pickValue,
    colorOptions: (profileBarId) => {
      const profile = profiles.get(profileBarId);
      return profile ? colorsOf(profile).map((c) => ({ value: String(c.colorId), label: c.name, hint: c.code })) : [];
    },
    pickColor: (profileBarId, colorId) => {
      const profile = profiles.get(profileBarId);
      const color = profile && colorsOf(profile).find((c) => c.colorId === colorId);
      return profile && color ? profilePatch(profile, color) : null;
    },
  };
}
