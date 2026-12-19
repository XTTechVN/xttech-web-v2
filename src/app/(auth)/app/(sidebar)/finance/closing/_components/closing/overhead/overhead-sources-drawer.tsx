'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getOverheadAllocationSources } from '@/actions';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, TabState, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, TAX_DEDUCTIBLE_BADGE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import { formatCurrency } from '@/utils';

export interface OverheadSourcesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  /** Có thì mã phiếu bấm được để mở chi tiết chứng từ */
  onOpenVoucherDetail?: (voucherId: number) => void;
}

const PAGE_SIZE = 20;

/** Danh sách dòng sổ cái cấu thành pool chi phí chung của kỳ (phân trang). Cha nên đặt `key` theo kỳ để về trang đầu khi đổi kỳ */
export function OverheadSourcesDrawer({
  isOpen,
  onClose,
  year,
  month,
  onOpenVoucherDetail,
}: OverheadSourcesDrawerProps) {
  const { can } = useCan();
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: ['finance', 'overhead-sources', year, month, offset],
    queryFn: () => getOverheadAllocationSources({ year, month, offset, limit: PAGE_SIZE }),
    enabled: isOpen && can('finance:read'),
    placeholderData: keepPreviousData,
  });

  const items = query.data?.items ?? [];
  const total = query.data?.meta.total ?? 0;
  const from = items.length > 0 ? offset + 1 : 0;
  const to = offset + items.length;

  const openVoucher = (voucherId: number) => {
    if (!onOpenVoucherDetail) return;
    onClose();
    onOpenVoucherDetail(voucherId);
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Chứng từ nguồn của chi phí chung" width={560}>
      <DrawerHeader compact title={`Chứng từ nguồn kỳ ${month}/${year}`} onClose={onClose} />
      <DrawerBody>
        <div className="pt-3">
          <TabState
            loading={query.isLoading}
            error={query.isError}
            onRetry={() => void query.refetch()}
            empty={items.length === 0}
            emptyText={`Kỳ ${month}/${year} không có chứng từ nguồn của chi phí chung.`}
          >
            <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80 bg-white">
              {items.map((line, index) => {
                const meta = TAX_DEDUCTIBLE_BADGE_MAP[line.isTaxDeductible ? 'true' : 'false'];
                return (
                  <li key={`${line.voucherId ?? 'none'}-${line.accountCode}-${offset + index}`} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {onOpenVoucherDetail && line.voucherId !== null ? (
                          <button
                            type="button"
                            onClick={() => openVoucher(line.voucherId as number)}
                            className="inline-flex min-h-11 cursor-pointer items-center font-mono text-sm font-bold text-primary underline-offset-2 hover:underline lg:min-h-0"
                          >
                            {line.voucherNo || '—'}
                          </button>
                        ) : (
                          <span className="font-mono text-sm font-bold text-slate-900">{line.voucherNo || '—'}</span>
                        )}
                        <span className="text-xs text-slate-500">{dayjs(line.postingDate).format('DD/MM/YYYY')}</span>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatCurrency(line.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono font-semibold">TK {line.accountCode}</span>
                      <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>
                    </div>
                    {line.description ? (
                      <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">{line.description}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </TabState>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs tabular-nums text-slate-500">
            {from}-{to} / {total}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              icon={<ChevronLeft size={16} />}
              iconOnly="mobile"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              icon={<ChevronRight size={16} />}
              iconOnly="mobile"
              disabled={!query.data?.meta.next}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Trang sau
            </Button>
          </div>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
