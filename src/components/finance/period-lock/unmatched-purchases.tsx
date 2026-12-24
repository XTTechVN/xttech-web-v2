'use client';

import { useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { getPeriodLocks, getSettlementPeriodCheck } from '@/actions';
import { Alert, Checkbox, Skeleton } from '@/components';
import { Button, Tag } from '@/components-remake';
import { SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import type { StatutoryPeriodType, UnmatchedPurchaseSupplier } from '@/types';
import { formatCurrency } from '@/utils';

/** Kỳ cuối phải kiểm của một lần khóa: theo tháng, tháng cuối quý, hoặc mọi quý trong năm */
export const periodMonths = (periodType: StatutoryPeriodType, periodIndex: number) =>
  periodType === 'annual' ? [3, 6, 9, 12] : [periodType === 'quarter' ? periodIndex * 3 : periodIndex];

/**
 * Hàng chưa đối chiếu và lời xác nhận trước khi khóa kỳ. Kỳ đã khóa sẵn thì không hỏi lại.
 * Đặt trong thành phần được dựng lại theo từng kỳ để ô xác nhận không dính sang kỳ khác.
 */
export function useUnmatchedConfirm(year: number, months: number[], note: string) {
  const [confirmed, setConfirmed] = useState(false);
  const locks = useQuery({
    queryKey: ['finance', 'period-locks-check', year],
    queryFn: () => getPeriodLocks({ year }),
    staleTime: 0,
    gcTime: 0,
  });
  const locked = new Set((locks.data ?? []).filter((l) => l.year === year && l.isLocked).map((l) => l.month));
  // Không đọc được trạng thái khóa thì vẫn kiểm mọi tháng
  const targets = locks.isLoading ? [] : months.filter((m) => !locked.has(m));
  const checks = useQueries({
    queries: targets.map((month) => ({
      queryKey: ['finance', 'settlement-period-check', year, month],
      queryFn: () => getSettlementPeriodCheck(year, month),
      staleTime: 0,
      gcTime: 0,
    })),
  });
  const required = checks.some((c) => c.data?.confirmationRequired);
  const loading = locks.isLoading || checks.some((c) => c.isLoading);
  return {
    groups: checks.flatMap((c) => (c.data && c.data.suppliers.length > 0 ? [c.data] : [])),
    loading,
    isError: checks.some((c) => c.isError),
    required,
    confirmed,
    setConfirmed,
    ready: !loading && (!required || (confirmed && note.trim().length >= SETTLEMENT_NOTE_MIN_REASON)),
    payload: required ? { confirmUnmatchedPurchases: confirmed } : {},
    refetch: () => Promise.all(checks.map((c) => c.refetch())),
  };
}

const PENDING_LABEL: Record<UnmatchedPurchaseSupplier['pendingMode'], string> = {
  in_transit: 'Còn chờ hàng',
  claim: 'Giao thiếu, chờ giải quyết',
  both: 'Chờ hàng và giao thiếu',
};

function SupplierRow({ supplier, required }: { supplier: UnmatchedPurchaseSupplier; required: boolean }) {
  // Kỳ không phải cuối quý thì không có gì để xác nhận, chỉ nhắc
  const mustConfirm = supplier.blocking && required;
  return (
    <li className="flex flex-col gap-1 py-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{supplier.supplierName}</span>
        {supplier.matchedAfterPeriodEnd ? (
          <Tag>Đã ghép ở kỳ sau</Tag>
        ) : (
          <Tag tone={mustConfirm ? 'red' : 'amber'}>{mustConfirm ? 'Cần xác nhận' : 'Nhắc kiểm tra'}</Tag>
        )}
      </div>
      {supplier.matchedAfterPeriodEnd ? (
        <p className="text-xs text-slate-600">
          Tại ngày cuối kỳ, hàng và nợ đang cao hơn thực tế{' '}
          <strong className="tabular-nums">{formatCurrency(supplier.doubleCountedAmount)}</strong>, kế toán trưởng xem khi lập báo cáo.
        </p>
      ) : (
        <p className="text-xs text-slate-600">
          {PENDING_LABEL[supplier.pendingMode]}: <span className="tabular-nums">{formatCurrency(supplier.pendingAmount)}</span>
        </p>
      )}
      {supplier.receiptCodes.length > 0 && <p className="font-mono text-xs text-slate-500">Phiếu, đơn: {supplier.receiptCodes.join(', ')}</p>}
    </li>
  );
}

export function UnmatchedPurchasesPanel({ check }: { check: ReturnType<typeof useUnmatchedConfirm> }) {
  if (check.loading) return <Skeleton className="h-16 w-full rounded-block" />;
  return (
    <>
      {check.isError && (
        <Alert variant="warning" title="Không kiểm tra được hàng chưa đối chiếu">
          <Button variant="outline" onClick={() => check.refetch()}>
            Thử lại
          </Button>
        </Alert>
      )}
      {check.groups.length > 0 && (
        <section className="rounded-block border border-amber-200 bg-amber-50/50 p-3">
          <h3 className="text-sm font-semibold text-slate-900">Nhà cung cấp còn hàng chưa đối chiếu</h3>
          {check.groups.map((group) => (
            <div key={group.month}>
              {check.groups.length > 1 && <h4 className="mt-2 text-xs font-semibold text-slate-600">{`Tính đến hết tháng ${group.month}/${group.year}`}</h4>}
              <ul className="divide-y divide-amber-100">
                {group.suppliers.map((s) => (
                  <SupplierRow key={`${s.supplierId}-${s.matchedAfterPeriodEnd}`} supplier={s} required={group.confirmationRequired} />
                ))}
              </ul>
            </div>
          ))}
          {check.required && (
            <div className="mt-2 border-t border-amber-200 pt-2">
              <Checkbox label="Đây là hai lô hàng khác nhau" checked={check.confirmed} onChange={(e) => check.setConfirmed(e.target.checked)} />
              <p className="mt-1 text-xs text-slate-600">Đây là kỳ cuối quý: cần đánh dấu và nhập ghi chú thì mới khóa được.</p>
            </div>
          )}
        </section>
      )}
    </>
  );
}
