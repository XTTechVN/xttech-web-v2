// Lựa chọn thư viện trên phiếu nhập và phần dữ liệu một dòng nhận được khi chọn
import type { SelectOption } from '@/components-remake/select';
import type { ReceiptCatalog, ReceiptCatalogColor, ReceiptCatalogProfile, WarehouseItem } from '@/types';
import { accessoryToCandidate, normalizeWarehouseCode, profileToCandidate } from '../utils/library-candidates';
import { itemPatch, type FormRow, type LibraryLink } from './receipt-rows';

export interface ReceiptLibrary {
  /** Mục thư viện nối sau danh sách vật tư trong kho ở ô tìm */
  options: SelectOption[];
  pick: (value: string) => Partial<FormRow> | null;
  colorOptions: (profileBarId: number) => SelectOption[];
  pickColor: (profileBarId: number, colorId: number) => Partial<FormRow> | null;
}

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

  return {
    options,
    pick: (value) => {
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
    },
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
