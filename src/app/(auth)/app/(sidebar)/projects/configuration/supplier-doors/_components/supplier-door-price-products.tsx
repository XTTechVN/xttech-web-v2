'use client';

import { InfoRow } from '@/components-remake';
import { isItemApplicable, useActivePriceCatalog, useCanViewSupplierPrice } from '@/components/supplier-price';
import type { SupplierDoor } from '@/types';

// Sản phẩm cơ bản của bảng giá đang hiệu lực mà mẫu cửa này được áp (chỉ xem; một truy vấn cho mỗi NCC nhờ cache)
export function SupplierDoorPriceProducts({ door }: { door: SupplierDoor }) {
  const canView = useCanViewSupplierPrice();
  const catalog = useActivePriceCatalog(door.supplierId).data;
  // Không có quyền xem chi tiết giá, hoặc NCC chưa có bảng giá đang hiệu lực: ẩn dòng
  if (!canView || !catalog) return null;

  const bases = catalog.items.filter(
    (i) => i.kind === 'base' && (!door.productType || !i.productType || i.productType === door.productType) && isItemApplicable(i, door.code),
  );
  return (
    <InfoRow label="Sản phẩm giá áp dụng">
      {bases.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {bases.map((b) => (
            <li key={b.code}>{b.name}</li>
          ))}
        </ul>
      ) : (
        <span className="text-amber-700">Chưa có sản phẩm giá áp dụng. Vào tab Bảng giá NCC để khai báo phạm vi áp dụng.</span>
      )}
    </InfoRow>
  );
}
