'use client';

import { useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getPeriodLocks, getSettlementPeriodCheck } from '@/actions';
import { Alert, Checkbox, Skeleton } from '@/components';
import { Button, Tag } from '@/components-remake';
import { SETTLEMENT_NOTE_MIN_REASON } from '@/config/finance-settlement';
import type { StatutoryPeriodType, UnmatchedPurchaseSupplier } from '@/types';
import { formatCurrency } from '@/utils';
import { InventoryCheckBlock } from './inventory-check-block';

/** Mọi tháng một lần khóa sẽ đụng tới: tháng cuối năm tài chính có thể rơi vào tháng bất kỳ */
export const periodMonths = (periodType: StatutoryPeriodType, periodIndex: number) => {
  if (periodType === 'month') return [periodIndex];
  const length = periodType === 'annual' ? 12 : 3;
  const first = periodType === 'annual' ? 1 : periodIndex * 3 - 2;
  return Array.from({ length }, (_, i) => first + i);
};

/**
 * Điều kiện trước khi khóa kỳ hoặc đánh dấu nộp: kỳ đã kết thúc chưa và các lời xác nhận, hỏi một lần.
 * Kỳ đã khóa sẵn thì không hỏi lại hàng chưa đối chiếu; đánh dấu nộp vẫn phải chờ kỳ kết thúc.
 * Đặt trong thành phần được dựng lại theo từng kỳ để ô xác nhận không dính sang kỳ khác.
 */
export function useUnmatchedConfirm(year: number, months: number[], note: string, action: 'lock' | 'file') {
  const [confirmed, setConfirmed] = useState(false);
  const [lastDayConfirmed, setLastDayConfirmed] = useState(false);
  const [inventoryConfirmed, setInventoryConfirmed] = useState(false);
  const locks = useQuery({
    queryKey: ['finance', 'period-locks-check', year],
    queryFn: () => getPeriodLocks({ year }),
    staleTime: 0,
    gcTime: 0,
  });
  const locked = new Set((locks.data ?? []).filter((l) => l.year === year && l.isLocked).map((l) => l.month));
  // Không đọc được trạng thái khóa thì vẫn kiểm mọi tháng
  const targets = locks.isLoading ? [] : months.filter((m) => !locked.has(m));
  const endMonth = Math.max(...months);
  // Tháng cuối kỳ luôn được hỏi để biết kỳ đã kết thúc chưa, kể cả khi đã khóa
  const queried = targets.includes(endMonth) ? targets : [...targets, endMonth];
  const checks = useQueries({
    queries: queried.map((month) => ({
      queryKey: ['finance', 'settlement-period-check', year, month, month === endMonth],
      queryFn: () => getSettlementPeriodCheck(year, month, month !== endMonth),
      staleTime: 0,
      gcTime: 0,
    })),
  });
  const targetChecks = checks.filter((_, i) => targets.includes(queried[i]));
  const loading = locks.isLoading || checks.some((c) => c.isLoading);

  const timing = checks[queried.indexOf(endMonth)]?.data?.lockTiming;
  const relocking = action === 'lock' && locked.has(endMonth);
  const periodEnd = dayjs(new Date(year, endMonth - 1, 1)).endOf('month');
  let blockedReason: string | null = null;
  if (action === 'file' && timing && timing !== 'ended') {
    blockedReason = `Đánh dấu nộp được từ ngày ${periodEnd.add(1, 'day').format('DD/MM/YYYY')}`;
  } else if (action === 'lock' && !relocking && timing === 'not_ended') {
    blockedReason = `Khóa được từ ngày ${periodEnd.format('DD/MM/YYYY')}`;
  }
  // Chưa tới lúc làm được thì chưa hỏi xác nhận
  const required = !blockedReason && targetChecks.some((c) => c.data?.confirmationRequired);
  const needsLastDay = action === 'lock' && !relocking && timing === 'last_day';
  // Máy chủ cho biết tháng nào là cuối năm tài chính còn lệch kho; không thì hiện số của tháng cuối kỳ
  const yearEnd = targetChecks.find((c) => c.data?.inventoryConfirmationRequired)?.data;
  const inventoryRequired = !blockedReason && Boolean(yearEnd);
  const noteRequired = required || inventoryRequired;

  return {
    // Kỳ nhiều tháng chỉ nhắc hàng chưa đối chiếu ở các tháng cuối quý
    groups: targetChecks.flatMap((c) =>
      c.data && c.data.suppliers.length > 0 && (months.length === 1 || c.data.month % 3 === 0) ? [c.data] : [],
    ),
    inventoryCheck: yearEnd ?? checks[queried.indexOf(endMonth)]?.data,
    inventoryRequired,
    inventoryConfirmed,
    setInventoryConfirmed,
    noteRequired,
    loading,
    isError: checks.some((c) => c.isError),
    required,
    confirmed,
    setConfirmed,
    blockedReason,
    needsLastDay,
    lastDayConfirmed,
    setLastDayConfirmed,
    ready:
      !loading &&
      !blockedReason &&
      (!needsLastDay || lastDayConfirmed) &&
      (!required || confirmed) &&
      (!inventoryRequired || inventoryConfirmed) &&
      (!noteRequired || note.trim().length >= SETTLEMENT_NOTE_MIN_REASON),
    payload: {
      ...(required ? { confirmUnmatchedPurchases: confirmed } : {}),
      ...(inventoryRequired ? { confirmInventoryMismatch: inventoryConfirmed } : {}),
      ...(needsLastDay ? { confirmLastDay: lastDayConfirmed } : {}),
    },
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

interface PanelProps {
  check: ReturnType<typeof useUnmatchedConfirm>;
  /** Đóng ngăn kéo trước khi chuyển sang tab Đối soát kho */
  onClose: () => void;
}

export function UnmatchedPurchasesPanel({ check, onClose }: PanelProps) {
  if (check.loading) return <Skeleton className="h-16 w-full rounded-block" />;
  return (
    <>
      {check.blockedReason && <Alert variant="warning" title={check.blockedReason} />}
      {check.needsLastDay && (
        <div className="rounded-block border border-amber-200 bg-amber-50/50 p-3">
          <Checkbox
            label="Từ giờ đến hết hôm nay, kho không duyệt được phiếu nhập, xuất."
            checked={check.lastDayConfirmed}
            onChange={(e) => check.setLastDayConfirmed(e.target.checked)}
          />
        </div>
      )}
      {check.isError && (
        <Alert variant="warning" title="Không kiểm tra được điều kiện của kỳ">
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
                  <SupplierRow key={`${s.supplierId}-${s.matchedAfterPeriodEnd}`} supplier={s} required={check.required && group.confirmationRequired} />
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
      <InventoryCheckBlock check={check} onClose={onClose} />
    </>
  );
}
