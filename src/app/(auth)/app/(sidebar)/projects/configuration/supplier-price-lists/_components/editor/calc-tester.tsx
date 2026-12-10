'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { calculateSupplierPrice, getSupplierPriceListCatalog } from '@/actions';
import { Input } from '@/components';
import { Button, Select } from '@/components-remake';
import {
  PriceBreakdown,
  SupplierPriceChecklist,
  WallThicknessInput,
  getDoorBases,
  getDoorSurchargeCodes,
  needsWallThickness,
  withRequiredAddons,
} from '@/components/supplier-price';
import { useCan } from '@/hooks/use-can';
import type { PriceSelection, SupplierPriceItem } from '@/types';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_CATALOG_KEY } from '../../_constants/supplier-price-lists.constants';
import { toPositiveInt } from './editor.constants';
import { useSupplierDoorOptions } from './use-supplier-door-options';

interface Props {
  priceListId: number;
  supplierId: number;
  /** Nội dung đang soạn: dùng khi chưa có catalog đã lưu (đang tải / không có quyền) */
  items: SupplierPriceItem[];
  /** Có thay đổi chưa lưu: phép thử chỉ tính theo nội dung đã lưu trên server */
  dirty: boolean;
}

// Thử tính giá vốn theo nội dung đã lưu của bảng giá (POST /calculate, không ghi dữ liệu). Mục chọn được theo mẫu cửa lấy từ
// catalog đã lưu (`GET /{id}/catalog`, Backend tính). FE không tự cộng giá
export function CalcTester({ priceListId, supplierId, items, dirty }: Props) {
  const { can } = useCan();
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [doorId, setDoorId] = useState<number | null>(null);
  const [baseCode, setBaseCode] = useState('');
  const [wallThicknessMm, setWallThicknessMm] = useState<number | null>(null);
  const [selections, setSelections] = useState<PriceSelection[]>([]);

  const catalogQuery = useQuery({
    queryKey: [PRICE_LIST_CATALOG_KEY, priceListId],
    queryFn: () => getSupplierPriceListCatalog(priceListId),
    enabled: can('supplier_price:read'),
    staleTime: 60_000,
  });
  const catalog = catalogQuery.data ?? null;
  const { doors } = useSupplierDoorOptions(supplierId);

  const sourceItems = catalog?.items ?? items;
  const bases = catalog ? getDoorBases(catalog, doorId) : items.filter((i) => i.kind === 'base' && i.code);
  const baseItem = bases.find((b) => b.code === baseCode) ?? null;
  const allowedCodes = getDoorSurchargeCodes(catalog, doorId);
  const requiresWall = needsWallThickness(catalog, doorId, [baseCode, ...selections.map((s) => s.itemCode)].filter(Boolean));

  // Mẫu cửa chọn được: mọi mẫu trong catalog (kể cả tạm ngưng); chưa có catalog thì theo danh mục mẫu cửa
  const doorOptions = useMemo(() => {
    const byId = new Map(doors.map((d) => [d.id, d]));
    const ids = catalog ? catalog.doors.map((d) => d.supplierDoorId) : doors.map((d) => d.id);
    return ids.map((id) => {
      const d = byId.get(id);
      return { value: String(id), label: d ? `${d.code} · ${d.name}${d.isActive ? '' : ' (ngưng)'}` : `Mẫu #${id}` };
    });
  }, [catalog, doors]);

  const calc = useMutation({
    mutationFn: () =>
      calculateSupplierPrice(priceListId, {
        widthMm: toPositiveInt(width) ?? 0,
        heightMm: toPositiveInt(height) ?? 0,
        supplierDoorId: doorId,
        baseItemCode: baseCode || null,
        wallThicknessMm: requiresWall ? wallThicknessMm : null,
        selections,
      }),
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể thử tính giá')),
  });

  // Đổi mẫu cửa: bỏ sản phẩm cơ bản đang chọn và khoản phát sinh không còn áp cho mẫu mới
  const changeDoor = (value: string) => {
    const next = value ? Number(value) : null;
    const allowed = getDoorSurchargeCodes(catalog, next);
    setDoorId(next);
    setBaseCode('');
    setSelections((prev) => (allowed === null ? prev : prev.filter((s) => allowed.includes(s.itemCode))));
  };

  const changeBase = (code: string) => {
    setBaseCode(code);
    setSelections((prev) => withRequiredAddons(bases.find((b) => b.code === code), sourceItems, prev, allowedCodes));
  };

  const submit = () => {
    if (!toPositiveInt(width) || !toPositiveInt(height)) return toast.error('Nhập chiều rộng và chiều cao (mm)');
    calc.mutate();
  };

  return (
    <div className="flex flex-col gap-4 pt-3">
      {dirty && <p className="rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Có thay đổi chưa lưu. Hãy lưu trước: phép thử chỉ tính theo nội dung đã lưu.</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input label="Rộng cửa (mm)" inputMode="numeric" className="tabular-nums" value={width} onChange={(e) => setWidth(e.target.value.replace(/\D/g, ''))} />
        <Input label="Cao cửa (mm)" inputMode="numeric" className="tabular-nums" value={height} onChange={(e) => setHeight(e.target.value.replace(/\D/g, ''))} />
        <div className="md:col-span-2">
          <Select side label="Mẫu cửa" value={doorId === null ? '' : String(doorId)} options={doorOptions} clearLabel="Không theo mẫu cửa" onChange={changeDoor} />
        </div>
        <div className="md:col-span-2">
          <Select
            side
            label="Sản phẩm cơ bản"
            value={baseCode}
            options={bases.map((b) => ({ value: b.code, label: `${b.code} · ${b.name}` }))}
            clearLabel="Tự chọn theo kích thước"
            onChange={changeBase}
          />
        </div>
        {requiresWall && (
          <div className="md:col-span-2">
            <WallThicknessInput value={wallThicknessMm} onChange={setWallThicknessMm} />
          </div>
        )}
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Mục phát sinh chọn thêm</p>
        <SupplierPriceChecklist items={sourceItems} allowedCodes={allowedCodes} baseItem={baseItem} selections={selections} onChange={setSelections} />
      </div>

      <div>
        <Button icon={<Calculator size={16} />} loading={calc.isPending} onClick={submit}>
          Thử tính
        </Button>
      </div>
      {calc.data && <PriceBreakdown breakdown={calc.data} />}
    </div>
  );
}
