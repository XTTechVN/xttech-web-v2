'use client';

import { DrawerSection, InfoRow, Tag, type TagTone } from '@/components-remake';
import { getItemColorLabel, isSameUnit } from '@/components/warehouse/utils/catalog-info';
import { normalizeWarehouseCode } from '@/components/warehouse/utils/library-candidates';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { WAREHOUSE_CATALOG_STATE_MAP } from '@/config';
import type { WarehouseCatalogState, WarehouseItem } from '@/types';

const STATE_TONE: Record<WarehouseCatalogState, TagTone> = { linked: 'green', removed: 'amber', unlinked: 'slate' };

// Mục "Danh mục vật tư" của drawer chi tiết; mã, tên, đơn vị danh mục chỉ hiện khi khác kho
export function ItemCatalogSection({ item: i }: { item: WarehouseItem }) {
  const catalogCode = i.catalogCode && normalizeWarehouseCode(i.catalogCode) !== normalizeWarehouseCode(i.itemCode) ? i.catalogCode : null;
  const catalogName = i.catalogName && i.catalogName.trim() !== i.itemName.trim() ? i.catalogName : null;
  const catalogUnit = i.catalogUnit && !isSameUnit(i.catalogUnit, i.unit) ? toDisplayUnit(i.catalogUnit) : null;
  const rows: [string, string | null][] = [
    ['Nhóm phụ kiện', i.categoryName],
    ['Hệ nhôm', i.seriesName],
    ['Hãng', i.brandName],
    ['Quy cách', i.specification],
    ['Màu sắc', getItemColorLabel(i)],
    ['Mã danh mục', catalogCode],
    ['Tên danh mục', catalogName],
    ['ĐVT danh mục', catalogUnit],
  ];
  const filled = rows.filter(([, value]) => !!value);
  if (!i.catalogState && filled.length === 0) return null;

  return (
    <DrawerSection title="Danh mục vật tư">
      {i.catalogState && (
        <InfoRow label="Trạng thái">
          <Tag tone={STATE_TONE[i.catalogState]}>{WAREHOUSE_CATALOG_STATE_MAP[i.catalogState]}</Tag>
        </InfoRow>
      )}
      {filled.map(([label, value]) => (
        <InfoRow key={label} label={label}>
          {value}
        </InfoRow>
      ))}
    </DrawerSection>
  );
}
