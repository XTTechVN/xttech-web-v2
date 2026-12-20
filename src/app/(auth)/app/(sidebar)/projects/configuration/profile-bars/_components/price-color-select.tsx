'use client';

import { useQuery } from '@tanstack/react-query';
import { getBrandColors } from '@/actions';
import { Select } from '@/components-remake';

interface Props {
  brandId: number | null;
  value: number | null;
  onChange: (colorId: number | null) => void;
}

// Màu dùng để tính cột "Đơn giá / cây"; để trống thì backend tự chọn màu mặc định
export function PriceColorSelect({ brandId, value, onChange }: Props) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['brand-colors', brandId, 'price-view'],
    queryFn: async () => (await getBrandColors({ brandId: brandId!, limit: 1000, offset: 0 })).items,
    enabled: brandId !== null,
  });

  return (
    <div className="w-full md:w-64">
      <Select
        label="Màu xem giá"
        value={value ? String(value) : ''}
        loading={brandId !== null && isLoading}
        options={data
          .filter((c) => c.isActive !== false)
          .map((c) => ({ value: String(c.id), label: c.name, hint: `${c.code} · ${(c.pricePerKg || 0).toLocaleString('vi-VN')} đ/kg` }))}
        clearLabel="Màu mặc định"
        placeholder="Màu mặc định"
        onChange={(v) => onChange(v ? Number(v) : null)}
      />
    </div>
  );
}
