'use client';

import { useQuery } from '@tanstack/react-query';
import { getAccessoryPriceHistory } from '@/actions';
import { DrawerSection, TabState, Tag } from '@/components-remake';
import { ACCESSORY_PRICE_SOURCE_MAP } from '@/config';
import { formatCurrency } from '@/utils';

const fmt = (iso: string) => new Date(iso).toLocaleString('vi-VN');

// Lịch sử đổi giá nhập của phụ kiện (20 lần gần nhất)
export function PriceHistorySection({ accessoryId, enabled }: { accessoryId: number; enabled: boolean }) {
  const q = useQuery({
    queryKey: ['accessory-price-history', accessoryId],
    queryFn: () => getAccessoryPriceHistory(accessoryId, { offset: 0, limit: 20 }),
    enabled,
  });
  const items = q.data?.items ?? [];
  if (!enabled) return null;
  return (
    <DrawerSection title="Lịch sử đổi giá" hint={q.data ? String(q.data.meta.total) : undefined}>
      <TabState
        loading={q.isLoading}
        error={q.isError}
        onRetry={() => q.refetch()}
        empty={items.length === 0}
        emptyText="Chưa có lần đổi giá nào."
      >
        <ul className="-mx-4 divide-y divide-slate-100">
          {items.map((h) => (
            <li key={h.id} className="px-4 py-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(h.oldPrice)} → {formatCurrency(h.newPrice)}
                </span>
                <Tag tone={h.source === 'receipt' ? 'blue' : 'slate'}>{ACCESSORY_PRICE_SOURCE_MAP[h.source] ?? h.source}</Tag>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {fmt(h.changedAt)}
                {h.source === 'receipt' && h.receiptCode ? ` · Phiếu ${h.receiptCode}` : ''}
                {h.changedByName ? ` · ${h.changedByName}` : ''}
              </p>
            </li>
          ))}
        </ul>
      </TabState>
    </DrawerSection>
  );
}
