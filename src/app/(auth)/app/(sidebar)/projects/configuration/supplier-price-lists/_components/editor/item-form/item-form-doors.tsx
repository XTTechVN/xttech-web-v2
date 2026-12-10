'use client';

import { useMemo, useState } from 'react';
import { Input } from '@/components';
import { Chip, ConfirmDelete, DrawerSection, SearchField } from '@/components-remake';
import { PRICE_APPLIES_SCOPE_OPTIONS, SUPPLIER_PRODUCT_TYPE_MAP } from '@/config';
import type { PriceAppliesScope, SupplierDoor, SupplierPriceAppliesTo, SupplierProductType } from '@/types';
import { ITEM_LIMIT_FIELDS, toPositiveInt } from '../editor.constants';
import { useSupplierDoorOptions } from '../use-supplier-door-options';
import type { ItemSectionProps } from './item-form-basic';
import { ItemFormPrefixes, RemovableChip } from './item-form-prefixes';

const SEARCH_THRESHOLD = 12;
const UNTYPED = 'untyped';

interface Props extends ItemSectionProps {
  supplierId: number;
}

// Khối 1 "Áp cho cửa nào": phạm vi `all` (mọi cửa) / `listed` (mẫu cửa đích danh `appliesTo.supplierDoorIds`, tiền tố mã ở
// phần nâng cao) và giới hạn khổ cửa. Mọi thay đổi gộp vào `appliesTo` hiện có, không ghi đè mất trường kia
export function ItemFormDoors({ item, onChange, supplierId }: Props) {
  const { query: doorsQuery, doors, canReadDoors } = useSupplierDoorOptions(supplierId);
  const { codePrefixes: prefixes, supplierDoorIds: doorIds } = item.appliesTo;
  const [search, setSearch] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);

  const selected = useMemo(() => new Set(doorIds), [doorIds]);
  const known = useMemo(() => new Set(doors.map((d) => d.id)), [doors]);
  // Id đã liên kết mà không có trong danh sách (đã xóa, thiếu quyền xem mẫu cửa): vẫn hiện để bỏ được
  const unknownIds = doorsQuery.isLoading ? [] : doorIds.filter((id) => !known.has(id));

  const keyword = search.trim().toLowerCase();
  const groups = useMemo(() => {
    const map = new Map<string, SupplierDoor[]>();
    doors
      // Mẫu cùng loại sản phẩm của mục và đang dùng; mẫu đã liên kết luôn hiện (kể cả khác loại, tạm ngưng) để bỏ chọn được
      .filter((d) => selected.has(d.id) || (d.isActive && (!item.productType || d.productType === item.productType)))
      .filter((d) => !keyword || `${d.code} ${d.name}`.toLowerCase().includes(keyword))
      .forEach((d) => map.set(d.productType ?? UNTYPED, [...(map.get(d.productType ?? UNTYPED) ?? []), d]));
    return [...map.entries()];
  }, [doors, keyword, item.productType, selected]);

  const setApplies = (patch: Partial<SupplierPriceAppliesTo>) =>
    onChange({ appliesScope: 'listed', appliesTo: { ...item.appliesTo, ...patch } });
  const toggleDoor = (id: number) => setApplies({ supplierDoorIds: selected.has(id) ? doorIds.filter((x) => x !== id) : [...doorIds, id] });

  const pickScope = (scope: PriceAppliesScope) => {
    if (scope === item.appliesScope) return;
    if (scope === 'all' && (doorIds.length > 0 || prefixes.length > 0)) return setConfirmAll(true);
    onChange({ appliesScope: scope });
  };
  const applyAll = () => {
    setConfirmAll(false);
    // BE chặn `all` còn kèm mẫu cửa / tiền tố (`APPLIES_SCOPE_CONFLICT`)
    onChange({ appliesScope: 'all', appliesTo: { ...item.appliesTo, codePrefixes: [], supplierDoorIds: [] } });
  };

  const listed = item.appliesScope === 'listed';

  return (
    <DrawerSection title="1. Áp cho cửa nào" hint="Mục áp cho mọi mẫu cửa của nhà cung cấp, hoặc chỉ các mẫu cửa được chọn đích danh.">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PRICE_APPLIES_SCOPE_OPTIONS.map((o) => (
            <Chip key={o.value} selected={item.appliesScope === o.value} onClick={() => pickScope(o.value)}>
              {o.label}
            </Chip>
          ))}
        </div>

        {listed && (
          <>
            {doorIds.length === 0 && prefixes.length === 0 && (
              <p className="text-xs text-amber-800">Chưa chọn mẫu cửa nào: mục sẽ không áp cho cửa nào và chưa kích hoạt được.</p>
            )}
            {doors.length > SEARCH_THRESHOLD && (
              <SearchField value={search} onChange={setSearch} placeholder="Tìm mã hoặc tên mẫu cửa" label="Tìm mẫu cửa" />
            )}
            {doorsQuery.isLoading && <p className="text-sm text-slate-500">Đang tải mẫu cửa...</p>}
            {doorsQuery.isError && <p className="text-sm text-red-700">Không tải được danh sách mẫu cửa.</p>}
            {!canReadDoors && <p className="text-sm text-slate-500">Bạn không có quyền xem danh mục mẫu cửa: chỉ bỏ được liên kết đã có.</p>}
            {doorsQuery.isSuccess && groups.length === 0 && (
              <p className="text-sm text-slate-500">
                {doors.length === 0 ? 'Nhà cung cấp chưa có mẫu cửa.' : 'Không có mẫu cửa đang dùng nào cùng loại sản phẩm với mục này.'}
              </p>
            )}
            {groups.map(([type, list]) => (
              <div key={type} className="flex flex-col gap-1.5">
                <p className="text-xs font-semibold text-slate-700">{type === UNTYPED ? 'Chưa phân loại' : SUPPLIER_PRODUCT_TYPE_MAP[type as SupplierProductType]}</p>
                <div className="flex flex-wrap gap-2">
                  {list.map((d) => (
                    <Chip key={d.id} selected={selected.has(d.id)} title={d.name} onClick={() => toggleDoor(d.id)}>
                      {d.code} · {d.name}
                      {!d.isActive && ' (ngưng)'}
                    </Chip>
                  ))}
                </div>
              </div>
            ))}
            {unknownIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {unknownIds.map((id) => (
                  <RemovableChip key={id} label={`Mẫu #${id} (ngưng / không thấy)`} removeLabel={`Bỏ liên kết mẫu cửa #${id}`} onRemove={() => toggleDoor(id)} />
                ))}
              </div>
            )}
            <ItemFormPrefixes prefixes={prefixes} onChange={(codePrefixes) => setApplies({ codePrefixes })} />
          </>
        )}

        <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Giới hạn khổ cửa (mm)</p>
          <p className="text-xs text-slate-500">Để trống = không giới hạn. Vượt giới hạn sẽ cảnh báo hoặc tự cộng phí khổ lớn.</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {ITEM_LIMIT_FIELDS.map((f) => (
              <Input
                key={f.key}
                label={f.label}
                inputMode="numeric"
                className="text-right tabular-nums"
                value={item[f.key] ?? ''}
                onChange={(e) => onChange({ [f.key]: toPositiveInt(e.target.value) })}
              />
            ))}
          </div>
        </div>
      </div>

      <ConfirmDelete
        isOpen={confirmAll}
        title="Áp cho mọi cửa?"
        pending={false}
        tone="primary"
        confirmLabel="Áp cho mọi cửa"
        warning=""
        onClose={() => setConfirmAll(false)}
        onConfirm={applyAll}
      >
        Mục đang liên kết <strong className="font-semibold text-slate-900">{doorIds.length}</strong> mẫu cửa và{' '}
        <strong className="font-semibold text-slate-900">{prefixes.length}</strong> tiền tố mã. Chuyển sang &quot;Mọi cửa&quot; sẽ bỏ hết các
        liên kết này. Thay đổi chỉ có hiệu lực sau khi bấm Lưu.
      </ConfirmDelete>
    </DrawerSection>
  );
}
