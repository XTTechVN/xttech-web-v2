'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AccessDenied } from '@/components/access-denied';
import { Button, PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import { StockCountSheet } from './_components/stock-count-sheet';

export default function WarehouseStockCountPage() {
  const router = useRouter();
  const { can, isReady } = useCan();

  if (!isReady) return null;
  if (!can('warehouse_receipt:create') || !can('warehouse_item:read')) return <AccessDenied />;

  return (
    <div className="flex min-h-full w-full flex-col gap-4 p-4 font-body text-slate-800 md:p-6">
      <div className="flex items-start justify-between gap-2">
        <PageHeading title="Cân kho hàng loạt" description="Nhập số đếm thực tế, hệ thống tự lập phiếu cho phần chênh lệch." className="mb-0" />
        <Button variant="outline" icon={<ArrowLeft size={18} />} iconOnly="mobile" onClick={() => router.push('/app/warehouse')}>
          Quay lại kho
        </Button>
      </div>
      <StockCountSheet />
    </div>
  );
}
