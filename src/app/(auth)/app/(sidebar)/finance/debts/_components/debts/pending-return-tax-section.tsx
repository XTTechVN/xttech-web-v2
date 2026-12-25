'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';
import { getPendingReturnTaxes } from '@/actions/finance';
import { Alert } from '@/components';
import { Button, TabState } from '@/components-remake';
import type { PendingReturnTax } from '@/types';
import { formatCurrency, getErrorMessage } from '@/utils';

const PAGE_SIZE = 20;

function PendingRow({ item, onOpen }: { item: PendingReturnTax; onOpen: () => void }) {
  const invoice = [item.invoiceSeries, item.invoiceNumber].filter(Boolean).join('-');
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5">
      <div className="min-w-0 flex-1 basis-56">
        <div className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.supplierName || 'Chưa rõ nhà cung cấp'}</div>
        <div className="text-xs text-slate-500 [overflow-wrap:anywhere]">
          {`Hóa đơn gốc ${invoice} ngày ${dayjs(item.invoiceDate).format('DD/MM/YYYY')}`}
          {item.returnCodes.length > 0 && ` · Phiếu trả ${item.returnCodes.join(', ')}`}
        </div>
        {item.unpostedInvoiceNumbers.length > 0 && (
          <div className="text-xs font-medium text-amber-700">
            Đã nhập, chưa ghi sổ: hóa đơn {item.unpostedInvoiceNumbers.join(', ')}
          </div>
        )}
      </div>
      <div className="text-right">
        <div className="text-xs text-slate-500">Thuế còn lại</div>
        <div className="font-mono font-bold tabular-nums text-slate-900">{formatCurrency(item.remainingVatAmount)}</div>
      </div>
      <Button variant="outline" onClick={onOpen}>
        Mở hóa đơn gốc
      </Button>
    </li>
  );
}

/** Hàng đã trả nhà cung cấp mà chưa ghi hóa đơn giảm thuế. Không có khoản nào thì ẩn cả mục */
export function PendingReturnTaxSection({ refreshSignal }: { refreshSignal: number }) {
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['finance', 'pending-return-tax', offset, refreshSignal],
    queryFn: () => getPendingReturnTaxes({ offset, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const items = data?.items ?? [];
  const total = data?.meta?.total ?? items.length;

  if (data && total === 0 && offset === 0) return null;

  return (
    <section aria-label="Hàng trả chờ hóa đơn giảm thuế" className="space-y-2">
      <h3 className="font-heading text-sm font-semibold text-slate-800">Hàng trả chờ hóa đơn giảm thuế</h3>
      <p className="text-xs text-slate-600">
        Nhập hóa đơn trả hàng của nhà cung cấp ở phần hóa đơn (chọn lý do Trả lại hàng), rồi ghi sổ.
      </p>
      {isError && (
        <Alert variant="danger" title="Không thể tải danh sách hàng trả">
          {getErrorMessage(error)}
        </Alert>
      )}
      <TabState
        loading={isLoading}
        error={isError && !data}
        onRetry={() => refetch()}
        empty={items.length === 0}
        emptyText="Không còn khoản nào ở trang này."
        emptyAction={
          <Button variant="outline" onClick={() => setOffset(0)}>
            Về trang đầu
          </Button>
        }
      >
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80 bg-white text-sm">
          {items.map((item) => (
            <PendingRow
              key={item.originalInvoiceId}
              item={item}
              onOpen={() => router.push(`/app/finance/debts/settlements/${item.originalInvoiceId}`)}
            />
          ))}
        </ul>
      </TabState>
      {total > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs tabular-nums text-slate-500">{`${offset + 1}-${Math.min(offset + PAGE_SIZE, total)} / ${total}`}</span>
          <Button variant="outline" disabled={offset === 0 || isFetching} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
            Trước
          </Button>
          <Button variant="outline" disabled={offset + PAGE_SIZE >= total || isFetching} onClick={() => setOffset(offset + PAGE_SIZE)}>
            Sau
          </Button>
        </div>
      )}
    </section>
  );
}
