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
    // Lề đặt ở từng khối để thanh đáy tràn hết trang
    <div className="flex min-h-full w-full flex-col font-body text-slate-800">
      <div className="flex w-full items-start justify-between gap-2 px-4 pt-4 md:px-6 md:pt-6">
        <PageHeading
          title="Cân kho hàng loạt"
          description="Chỉ dòng khác tồn mới được ghi. Duyệt hoặc hủy hết phiếu nhập, xuất đang chờ trước khi đếm."
          className="mb-0"
        />
        <Button variant="outline" icon={<ArrowLeft size={18} />} iconOnly="mobile" onClick={() => router.push('/app/warehouse')}>
          Quay lại kho
        </Button>
      </div>
      <StockCountSheet />
    </div>
  );
}
