'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Eye } from 'lucide-react';
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerSection,
  InfoRow,
  TabState,
  Tag,
} from '@/components-remake';
import { getClosingPeriodDetail } from '@/actions';
import {
  CLOSING_PERIOD_STATUS_MAP,
  CLOSING_STEP_MAP,
  FINANCE_BADGE_TONE_MAP,
  VOUCHER_TYPE_MAP,
} from '@/config/finance';
import type { ClosingPeriodSummary } from '@/types';
import { formatCurrency } from '@/utils';

export const fmtPeriodDateTime = (value: string | null) =>
  value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—';

export const formatPeriodTitle = (year: number, month: number) =>
  `Tháng ${String(month).padStart(2, '0')}/${year}`;

export function ClosingPeriodStatusTag({ status }: { status: ClosingPeriodSummary['status'] }) {
  const meta = CLOSING_PERIOD_STATUS_MAP[status];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

interface ClosingPeriodDetailDrawerProps {
  target: { year: number; month: number } | null;
  enabled: boolean;
  onClose: () => void;
  onOpenVoucherDetail: (voucherId: number) => void;
}

/** Ngăn kéo xem chi tiết kỳ kết chuyển và danh sách chứng từ đã lập trong kỳ */
export function ClosingPeriodDetailDrawer({
  target,
  enabled,
  onClose,
  onOpenVoucherDetail,
}: ClosingPeriodDetailDrawerProps) {
  const detailQuery = useQuery({
    queryKey: ['finance', 'closing', 'period-detail', target?.year, target?.month],
    queryFn: () => getClosingPeriodDetail(target!.year, target!.month),
    enabled: enabled && target !== null,
  });

  const detailData = detailQuery.data;

  return (
    <Drawer
      isOpen={target !== null}
      onClose={onClose}
      label={target ? `Chứng từ kết chuyển ${formatPeriodTitle(target.year, target.month)}` : 'Chi tiết kỳ kết chuyển'}
      width={560}
    >
      <DrawerHeader
        title={target ? `Kết chuyển ${formatPeriodTitle(target.year, target.month)}` : ''}
        description={
          detailData
            ? `${detailData.voucherCount} chứng từ · Thực hiện ${fmtPeriodDateTime(detailData.postedAt)}`
            : undefined
        }
        onClose={onClose}
      />
      <DrawerBody>
        <TabState
          loading={detailQuery.isLoading}
          error={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          empty={!detailQuery.isLoading && !detailQuery.isError && !detailData}
          emptyText="Không tìm thấy chứng từ kết chuyển của kỳ này."
        >
          {detailData && (
            <>
              <DrawerSection title="Tổng quan kỳ kết chuyển">
                <dl className="flex flex-col gap-2.5">
                  <InfoRow label="Trạng thái">
                    <ClosingPeriodStatusTag status={detailData.status} />
                  </InfoRow>
                  <InfoRow label="Người chạy">{detailData.postedByName || '—'}</InfoRow>
                  <InfoRow label="Thời điểm">{fmtPeriodDateTime(detailData.postedAt)}</InfoRow>
                  <InfoRow label="LN trước thuế">
                    <span className="font-mono tabular-nums">{formatCurrency(detailData.profitBeforeTax)}</span>
                  </InfoRow>
                  <InfoRow label="Thuế TNDN">
                    <span className="font-mono tabular-nums">{formatCurrency(detailData.citExpense)}</span>
                  </InfoRow>
                  <InfoRow label="LN sau thuế">
                    <span className="font-mono font-semibold tabular-nums">
                      {formatCurrency(detailData.netProfitAfterTax)}
                    </span>
                  </InfoRow>
                </dl>
              </DrawerSection>

              <DrawerSection title="Danh sách chứng từ" hint="Bấm số chứng từ để xem bút toán chi tiết">
                {detailData.vouchers.length === 0 ? (
                  <p className="text-sm text-slate-500">Không có chứng từ nào trong kỳ này.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {detailData.vouchers.map((v) => {
                      const stepLabel = v.stepCode
                        ? CLOSING_STEP_MAP[v.stepCode]?.label
                        : 'Kết chuyển cuối kỳ (mẫu cũ)';
                      const typeMeta = VOUCHER_TYPE_MAP[v.voucherType];
                      return (
                        <li key={v.voucherId} className="flex flex-col gap-1.5 py-2.5 text-sm first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenVoucherDetail(v.voucherId)}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control font-mono font-bold text-primary hover:underline md:min-h-0"
                            >
                              <Eye size={14} />
                              {v.voucherNo}
                            </button>
                            <div className="flex items-center gap-2">
                              <ClosingPeriodStatusTag status={v.status} />
                              <span className="font-mono font-semibold tabular-nums text-slate-900">
                                {formatCurrency(v.totalAmount)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600">{stepLabel}</p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <Tag tone={FINANCE_BADGE_TONE_MAP[typeMeta.variant]}>
                              {typeMeta.shortLabel || typeMeta.label}
                            </Tag>
                            <span>{`Ngày ghi sổ ${dayjs(v.postingDate).format('DD/MM/YYYY')}`}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </DrawerSection>
            </>
          )}
        </TabState>
      </DrawerBody>
    </Drawer>
  );
}
