import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getBrands, getDoorSeriesList } from '@/actions';
import { POSITION_DOOR_TYPE_LABEL_MAP } from '@/config';
import { useCan } from '@/hooks';
import type { QuotationDoorItemSnapshot } from '@/types';

const ALL = 'all';
const NONE = 'other';

type FilterKey = 'floor' | 'type' | 'brand' | 'series';

const FILTER_KEY_OF: Record<FilterKey, (item: QuotationDoorItemSnapshot) => string> = {
  floor: (i) => i.floorName,
  type: (i) => i.doorType || NONE,
  brand: (i) => (i.brandId ? String(i.brandId) : NONE),
  series: (i) => (i.doorSeriesId ? String(i.doorSeriesId) : NONE),
};

const INITIAL_VALUES: Record<FilterKey, string> = { floor: ALL, type: ALL, brand: ALL, series: ALL };

const matches = (item: QuotationDoorItemSnapshot, key: FilterKey, value: string) =>
  value === ALL || FILTER_KEY_OF[key](item) === value;

const distinct = (items: QuotationDoorItemSnapshot[], key: FilterKey) =>
  Array.from(new Set(items.map(FILTER_KEY_OF[key])));

const nameMap = (list?: { id: number; name: string }[]) =>
  new Map((list || []).map((x) => [String(x.id), x.name]));

/** Bộ lọc bảng cửa trong báo giá: tầng, loại cửa, hãng nhôm, hệ nhôm */
export function useQuotationDoorFilters(items: QuotationDoorItemSnapshot[]) {
  const { can } = useCan();
  const canReadCatalog = can('catalog:read');
  const [values, setValues] = useState<Record<FilterKey, string>>(INITIAL_VALUES);

  // Dùng chung queryKey với hộp chọn cửa mẫu để tái sử dụng cache danh mục
  const { data: brandsData } = useQuery({
    queryKey: ['brands-picker', 'aluminum'],
    queryFn: () => getBrands({ limit: 100, brandType: 'aluminum' }),
    enabled: canReadCatalog,
    staleTime: 60_000,
  });
  const { data: seriesData } = useQuery({
    queryKey: ['series-picker', ALL],
    queryFn: () => getDoorSeriesList({ limit: 500 }),
    enabled: canReadCatalog,
    staleTime: 60_000,
  });

  const visibleItems = useMemo(
    () =>
      items.filter((item) =>
        (Object.keys(values) as FilterKey[]).every((key) => matches(item, key, values[key])),
      ),
    [items, values],
  );

  const filters = useMemo(() => {
    const brandNames = nameMap(brandsData?.items);
    const seriesNames = nameMap(seriesData?.items);
    const toOptions = (keys: string[], label: (key: string) => string) =>
      keys.map((value) => ({ value, label: label(value) }));
    // Hệ nhôm chỉ liệt kê theo hãng đang chọn
    const seriesPool = items.filter((i) => matches(i, 'brand', values.brand));

    const list: {
      key: FilterKey;
      ariaLabel: string;
      allLabel: string;
      options: { value: string; label: string }[];
    }[] = [
      {
        key: 'floor',
        ariaLabel: 'Lọc theo tầng',
        allLabel: 'Tất cả tầng',
        options: toOptions(distinct(items, 'floor'), (k) => k),
      },
      {
        key: 'type',
        ariaLabel: 'Lọc theo loại cửa',
        allLabel: 'Tất cả loại cửa',
        options: toOptions(distinct(items, 'type'), (k) =>
          k === NONE ? 'Khác' : (POSITION_DOOR_TYPE_LABEL_MAP[k] ?? k),
        ),
      },
    ];
    if (canReadCatalog) {
      list.push(
        {
          key: 'brand',
          ariaLabel: 'Lọc theo hãng nhôm',
          allLabel: 'Tất cả hãng nhôm',
          options: toOptions(distinct(items, 'brand'), (k) =>
            k === NONE ? 'Chưa có hãng' : (brandNames.get(k) ?? `Hãng #${k}`),
          ),
        },
        {
          key: 'series',
          ariaLabel: 'Lọc theo hệ nhôm',
          allLabel: 'Tất cả hệ nhôm',
          options: toOptions(distinct(seriesPool, 'series'), (k) =>
            k === NONE ? 'Chưa có hệ' : (seriesNames.get(k) ?? `Hệ #${k}`),
          ),
        },
      );
    }
    return list.map((f) => ({ ...f, value: values[f.key] }));
  }, [items, values, brandsData, seriesData, canReadCatalog]);

  const setFilter = (key: FilterKey, value: string) =>
    setValues((prev) => ({
      ...prev,
      [key]: value,
      // Đổi hãng thì bỏ lọc hệ để tránh chọn hệ không thuộc hãng
      ...(key === 'brand' ? { series: ALL } : null),
    }));

  return { filters, setFilter, visibleItems, allValue: ALL };
}
