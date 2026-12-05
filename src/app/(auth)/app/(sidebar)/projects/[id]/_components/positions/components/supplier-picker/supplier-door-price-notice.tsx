'use client';

import { AlertTriangle, Info } from 'lucide-react';
import { useDoorPriceCoverage } from '@/components/supplier-price';
import { useCan } from '@/hooks';
import type { SupplierDoor } from '@/types';

// Đầu bước nhập thông số: nói thẳng mẫu cửa này sẽ lấy giá từ đâu (đơn giá/m², bảng giá, hay phải nhập tay)
export function SupplierDoorPriceNotice({ door }: { door: SupplierDoor }) {
  const { can } = useCan();
  const coverage = useDoorPriceCoverage([door]).get(door.id);
  const canDeclare = can('supplier_price:read') && can('supplier_price:update') && can('supplier_price:create');

  if (coverage === 'reference') {
    return (
      <p className="flex items-start gap-2 rounded-control border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
        <Info className="mt-0.5 size-4 flex-none" aria-hidden />
        Giá tính theo đơn giá/m² của mẫu cửa (NCC chưa có bảng giá đang hiệu lực).
      </p>
    );
  }
  if (coverage === 'missing') {
    return (
      <div className="flex items-start gap-2 rounded-control border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 size-4 flex-none" aria-hidden />
        <p>
          Mẫu này chưa có giá trong bảng của NCC. Nhập tay giá cho vị trí này, hoặc nhờ bộ phận kỹ thuật khai báo giá.
          {canDeclare && (
            <>
              {' '}
              <a
                href={`/app/projects/configuration?tab=supplier-price-lists&forDoor=${door.id}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline"
              >
                Khai báo giá (mở tab mới)
              </a>
            </>
          )}
        </p>
      </div>
    );
  }
  return null;
}
