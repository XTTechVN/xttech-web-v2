'use client';

import { useQuery } from '@tanstack/react-query';
import { getProjectQuotation } from '@/actions';
import { Skeleton } from '@/components';
import { MissingColorPriceBanner } from '@/components/quotation';
import { useCan } from '@/hooks';

// Danh sách tổng không trả `missingColorPrice*`: lấy từ chi tiết để người duyệt thấy trước khi bấm Duyệt
export function MissingColorPriceNotice({ projectId, quotationId }: { projectId: number; quotationId: number }) {
  const { can } = useCan();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['project_quotation_detail', projectId, quotationId],
    queryFn: () => getProjectQuotation(projectId, quotationId),
    enabled: can('quotation:read'),
    refetchOnMount: 'always',
  });

  if (isLoading) return <Skeleton className="mb-4 h-10 w-full rounded-control" />;
  if (isError) return <p className="mb-4 text-xs text-amber-700">Không kiểm tra được bộ cửa dùng màu chưa có giá/kg.</p>;
  if (!data?.missingColorPriceDoorsCount) return null;
  return (
    <div className="mb-4">
      <MissingColorPriceBanner {...data} />
    </div>
  );
}
