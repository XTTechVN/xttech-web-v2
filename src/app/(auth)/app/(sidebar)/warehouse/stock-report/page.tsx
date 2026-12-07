'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AccessDenied } from '@/components/access-denied';
import { Button, PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import { StockReport } from './_components/report';

export default function WarehouseStockReportPage() {
  const router = useRouter();
  const { can, isReady } = useCan();

  if (!isReady) return null;
  if (!can('warehouse_receipt:read')) return <AccessDenied />;

  return (
    <div className="flex w-full flex-col gap-4 p-4 font-body text-slate-800 md:p-6">
      <div className="flex items-start justify-between gap-2">
        <PageHeading title="Kiểm tra tồn kho" description="Nhập - xuất - tồn và giá trị kho theo kỳ." className="mb-0" />
        <Button variant="outline" icon={<ArrowLeft size={18} />} iconOnly="mobile" onClick={() => router.push('/app/warehouse')}>
          Quay lại kho
        </Button>
      </div>
      <StockReport />
    </div>
  );
}
