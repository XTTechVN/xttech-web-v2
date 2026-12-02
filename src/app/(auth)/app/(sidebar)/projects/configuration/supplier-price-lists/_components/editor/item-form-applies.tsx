'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, X } from 'lucide-react';
import { getSupplierDoors } from '@/actions';
import { Input } from '@/components';
import { Button, Chip, DrawerSection, SearchField } from '@/components-remake';
import { SUPPLIER_PRODUCT_TYPE_MAP } from '@/config';
import { useCan } from '@/hooks/use-can';
import type { SupplierDoor, SupplierProductType } from '@/types';
import type { ItemSectionProps } from './item-form-basic';

const SEARCH_THRESHOLD = 12;
const UNTYPED = 'untyped';

const parsePrefixes = (raw: string): string[] =>
  raw
    .split(/[,\s;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

interface Props extends ItemSectionProps {
  supplierId: number;
}

// Mục 4: mẫu cửa NCC mà mục này áp dụng. Ghi vào `appliesTo.codePrefixes` (mã đầy đủ của mẫu được tick,
// hoặc tiền tố tự do). Rỗng = áp cho mọi mẫu cửa cùng loại sản phẩm
export function ItemFormApplies({ item, onChange, supplierId }: Props) {
  const { can } = useCan();
  const prefixes = item.appliesTo.codePrefixes;
  const [search, setSearch] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState<boolean | null>(null);
  const [raw, setRaw] = useState('');

  const doorsQuery = useQuery({
    queryKey: ['supplier-doors-for-price-applies', supplierId],
    queryFn: () => getSupplierDoors({ supplierId, isActive: true, limit: 9999 }),
    enabled: can('catalog:read') && !!supplierId,
    staleTime: 60_000,
  });
  const doors = useMemo(() => doorsQuery.data?.items ?? [], [doorsQuery.data]);

  const doorCodes = useMemo(() => new Set(doors.map((d) => d.code.toLowerCase())), [doors]);
  const selected = useMemo(() => new Set(prefixes.map((p) => p.toLowerCase())), [prefixes]);
  // Tiền tố không khớp đúng mã đầy đủ của mẫu cửa nào (VD BR1): giữ nguyên, hiển thị thành chip xóa được
  const freePrefixes = prefixes.filter((p) => !doorCodes.has(p.toLowerCase()));

  const keyword = search.trim().toLowerCase();
  const groups = useMemo(() => {
    const map = new Map<string, SupplierDoor[]>();
    doors
      // Chỉ liệt kê mẫu cùng loại sản phẩm của mục; mẫu khác loại đã được tick từ trước vẫn hiện để bỏ chọn được
      .filter((d) => !item.productType || d.productType === item.productType || selected.has(d.code.toLowerCase()))
      .filter((d) => !keyword || `${d.code} ${d.name}`.toLowerCase().includes(keyword))
      .forEach((d) => map.set(d.productType ?? UNTYPED, [...(map.get(d.productType ?? UNTYPED) ?? []), d]));
    return [...map.entries()];
  }, [doors, keyword, item.productType, selected]);

  const set = (next: string[]) => onChange({ appliesTo: { codePrefixes: next } });
  const toggleDoor = (d: SupplierDoor) => {
    const key = d.code.toLowerCase();
    set(selected.has(key) ? prefixes.filter((p) => p.toLowerCase() !== key) : [...prefixes, d.code]);
  };

  const advancedShown = advancedOpen ?? freePrefixes.length > 0;
  const addTyped = () => {
    const typed = parsePrefixes(raw).filter((p) => !selected.has(p.toLowerCase()));
    if (typed.length > 0) set([...prefixes, ...new Set(typed)]);
    setRaw('');
  };

  return (
    <DrawerSection
      title="Phạm vi áp dụng"
      hint="Chọn các mẫu cửa của nhà cung cấp mà mục này áp dụng. Để trống = áp cho mọi mẫu cửa cùng loại sản phẩm."
    >
      <div className="flex flex-col gap-3">
        {doors.length > SEARCH_THRESHOLD && (
          <SearchField value={search} onChange={setSearch} placeholder="Tìm mã hoặc tên mẫu cửa" label="Tìm mẫu cửa" />
        )}
        {doorsQuery.isLoading && <p className="text-sm text-slate-500">Đang tải mẫu cửa...</p>}
        {doorsQuery.isError && <p className="text-sm text-red-700">Không tải được danh sách mẫu cửa.</p>}
        {!doorsQuery.isLoading && !doorsQuery.isError && can('catalog:read') && groups.length === 0 && (
          <p className="text-sm text-slate-500">
            {doors.length === 0 ? 'Nhà cung cấp chưa có mẫu cửa đang sử dụng.' : 'Không có mẫu cửa nào cùng loại sản phẩm với mục này.'}
          </p>
        )}
        {groups.map(([type, list]) => (
          <div key={type} className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-slate-700">{type === UNTYPED ? 'Chưa phân loại' : SUPPLIER_PRODUCT_TYPE_MAP[type as SupplierProductType]}</p>
            <div className="flex flex-wrap gap-2">
              {list.map((d) => (
                <Chip key={d.id} selected={selected.has(d.code.toLowerCase())} title={d.name} onClick={() => toggleDoor(d)}>
                  {d.code} · {d.name}
                </Chip>
              ))}
            </div>
          </div>
        ))}

        {freePrefixes.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold text-slate-700">Tiền tố tự do</p>
            <div className="flex flex-wrap gap-2">
              {freePrefixes.map((p) => (
                <span key={p} className="inline-flex min-h-10 items-center gap-1 rounded-control border border-primary bg-primary/10 pl-3 pr-1 text-sm font-medium text-primary">
                  {p}
                  <button
                    type="button"
                    aria-label={`Bỏ tiền tố ${p}`}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-control md:hover:bg-primary/10"
                    onClick={() => set(prefixes.filter((x) => x !== p))}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <button
            type="button"
            aria-expanded={advancedShown}
            className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-slate-600 md:hover:text-primary"
            onClick={() => setAdvancedOpen(!advancedShown)}
          >
            <ChevronDown size={14} className={advancedShown ? 'rotate-180' : ''} aria-hidden />
            Nâng cao: thêm tiền tố mã bằng tay
          </button>
          {advancedShown && (
            <div className="mt-2 flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  aria-label="Thêm tiền tố mã mẫu cửa"
                  value={raw}
                  placeholder="VD: BR1, BR3 (không phân biệt hoa/thường)"
                  onChange={(e) => setRaw(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    addTyped();
                  }}
                />
              </div>
              <Button variant="outline" disabled={parsePrefixes(raw).length === 0} onClick={addTyped}>
                Thêm
              </Button>
            </div>
          )}
        </div>
      </div>
    </DrawerSection>
  );
}
