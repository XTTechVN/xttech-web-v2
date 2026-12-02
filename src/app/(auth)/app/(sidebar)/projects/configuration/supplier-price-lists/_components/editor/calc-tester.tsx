'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Calculator } from 'lucide-react';
import toast from 'react-hot-toast';
import { calculateSupplierPrice } from '@/actions';
import { Input } from '@/components';
import { Button, Select } from '@/components-remake';
import { PriceBreakdown, SupplierPriceChecklist, withRequiredAddons } from '@/components/supplier-price';
import type { PriceSelection, SupplierPriceItem } from '@/types';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import { toPositiveInt } from './editor.constants';

interface Props {
  priceListId: number;
  items: SupplierPriceItem[];
  /** Có thay đổi chưa lưu: phép thử chỉ tính theo nội dung đã lưu trên server */
  dirty: boolean;
}

// Thử tính giá vốn theo nội dung đã lưu của bảng giá (POST /calculate, không ghi dữ liệu). FE không tự cộng giá
export function CalcTester({ priceListId, items, dirty }: Props) {
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [baseCode, setBaseCode] = useState('');
  const [selections, setSelections] = useState<PriceSelection[]>([]);

  const bases = items.filter((i) => i.kind === 'base' && i.code);
  const baseItem = bases.find((b) => b.code === baseCode) ?? null;

  const calc = useMutation({
    mutationFn: () =>
      calculateSupplierPrice(priceListId, {
        widthMm: toPositiveInt(width) ?? 0,
        heightMm: toPositiveInt(height) ?? 0,
        baseItemCode: baseCode || null,
        selections,
      }),
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể thử tính giá')),
  });

  const changeBase = (code: string) => {
    setBaseCode(code);
    setSelections((prev) => withRequiredAddons(bases.find((b) => b.code === code), items, prev));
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
          <Select
            side
            label="Sản phẩm cơ bản"
            value={baseCode}
            options={bases.map((b) => ({ value: b.code, label: `${b.code} · ${b.name}` }))}
            clearLabel="Tự chọn theo kích thước"
            onChange={changeBase}
          />
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold text-slate-700">Mục phát sinh chọn thêm</p>
        <SupplierPriceChecklist items={items} baseItem={baseItem} selections={selections} onChange={setSelections} />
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
