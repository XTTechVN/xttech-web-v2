'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Download, Eye } from 'lucide-react';
import { Alert } from '@/components';
import { Button, SearchField, TabState, Tag } from '@/components-remake';
import { getNonDeductibleReport } from '@/actions';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge, VOUCHER_TYPE_MAP } from '@/config/finance';
import { formatCurrency, getErrorMessage, includesSearchText } from '@/utils';
import { cn } from '@/utils/cn';
import { exportNonDeductibleExcel } from '@/utils/finance/excel';
import { CitEstimateCard, DateRangeFields, LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { VOUCHER_INVOICE_FLAG_MAP } from './tax.constants';

interface CitB4SectionProps {
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

export function CitB4Section({
  refreshSignal = 0,
  onOpenVoucherDetail,
}: CitB4SectionProps) {
  const { th, td, num } = LEDGER_CLASS;
  const [search, setSearch] = useState('');
  const [{ fromDate, toDate }, setDateRange] = useState(() => ({
    fromDate: dayjs().startOf('year').format('YYYY-MM-DD'),
    toDate: dayjs().format('YYYY-MM-DD'),
  }));

  const { data: report, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-cit-b4-report', fromDate, toDate, refreshSignal],
    queryFn: () => getNonDeductibleReport({ fromDate, toDate }),
  });

  const items = useMemo(() => {
    const raw = report?.items || [];
    if (!search.trim()) return raw;
    return raw.filter(
      (item) =>
        includesSearchText(item.voucherNo, search) ||
        includesSearchText(item.contactName || item.partnerName, search) ||
        includesSearchText(item.projectCode || item.projectName, search) ||
        includesSearchText(item.description, search),
    );
  }, [report?.items, search]);

  const filteredTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.totalAmount, 0),
    [items],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <DateRangeFields fromDate={fromDate} toDate={toDate} onChange={setDateRange} className="md:w-80" />
          <SearchField
            label="Tìm chứng từ chi phí loại trừ B4"
            placeholder="Tìm số CT, đối tượng, công trình, diễn giải..."
            value={search}
            onChange={setSearch}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {report && <Tag tone="amber">{`Tổng loại trừ B4: ${formatCurrency(report.totalNonDeductibleAmount)}`}</Tag>}
          {report && (
            <Button variant="outline" icon={<Download size={16} />} onClick={() => exportNonDeductibleExcel(report)}>
              Xuất Excel B4
            </Button>
          )}
        </div>
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải bảng kê chi phí loại trừ TNDN (B4)">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !report}
        onRetry={() => refetch()}
        empty={!report}
        emptyText="Chưa có số liệu chi phí loại trừ B4 trong khoảng thời gian này."
      >
        {report && (
          <div className="space-y-3">
            <CitEstimateCard metrics={report} periodLabel={`${fromDate} → ${toDate}`} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Danh sách chứng từ chi phí không được trừ TNDN — Chỉ tiêu B4 ({items.length})
              </h3>
              <span className="text-xs text-slate-500">
                Tổng hợp từ 1 Sổ Tài chính (không HĐ GTGT hợp lệ hoặc chi tiền mặt vượt ngưỡng)
              </span>
            </div>

            <LedgerTable caption="Chứng từ chi phí không được trừ TNDN, chỉ tiêu B4" cols={['w-[11%]', 'w-[9%]', 'w-[9%]', 'w-[14%]', 'w-[15%]', '', 'w-[12%]', 'w-[8%]']} tableClassName="min-w-[72rem]">
              <thead className={LEDGER_CLASS.head}>
                <tr>
                  <th scope="col" className={th}>Số CT</th>
                  <th scope="col" className={th}>Ngày ghi sổ</th>
                  <th scope="col" className={th}>Loại CT</th>
                  <th scope="col" className={th}>Tính hợp lệ &amp; Cảnh báo B4</th>
                  <th scope="col" className={th}>Đối tượng / Công trình</th>
                  <th scope="col" className={th}>Diễn giải</th>
                  <th scope="col" className={cn(th, 'text-right')}>Số tiền (VNĐ)</th>
                  <th scope="col" className={cn(th, 'text-right')}>Chi tiết</th>
                </tr>
              </thead>
              <tbody className={LEDGER_CLASS.body}>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      Không có chứng từ chi phí bị loại trừ B4 trong khoảng thời gian này.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const typeMeta = VOUCHER_TYPE_MAP[item.voucherType];
                    const taxBadge = getTaxDeductibleBadge(item.isTaxDeductible);
                    const invFlag = VOUCHER_INVOICE_FLAG_MAP[item.hasValidInvoice ? 'true' : 'false'];
                    return (
                      <tr key={item.id} className={LEDGER_CLASS.row}>
                        <td className={cn(td, 'whitespace-nowrap font-mono font-bold text-slate-900')}>
                          {item.voucherNo}
                        </td>
                        <td className={cn(td, 'whitespace-nowrap font-mono')}>
                          {item.postingDate.slice(0, 10)}
                        </td>
                        <td className={td}>
                          <Tag tone={typeMeta ? FINANCE_BADGE_TONE_MAP[typeMeta.variant] : 'slate'}>
                            {typeMeta?.shortLabel || item.voucherType}
                          </Tag>
                        </td>
                        <td className={td}>
                          <div className="flex flex-wrap items-center gap-1">
                            <Tag tone={FINANCE_BADGE_TONE_MAP[taxBadge.variant]}>
                              {taxBadge.shortLabel || taxBadge.label}
                            </Tag>
                            <Tag tone={FINANCE_BADGE_TONE_MAP[invFlag.variant]}>{invFlag.label}</Tag>
                            {item.nonCashWarning && <Tag tone="red">Tiền mặt vượt ngưỡng</Tag>}
                          </div>
                        </td>
                        <td className={td}>
                          <div className="font-medium text-slate-800">
                            {item.contactName || item.partnerName || '---'}
                          </div>
                          {item.projectName && (
                            <div className="text-xs text-primary">{item.projectCode || item.projectName}</div>
                          )}
                        </td>
                        <td className={cn(td, 'max-w-xs truncate')}>{item.description}</td>
                        <td className={cn(td, num, 'font-bold text-slate-900')}>
                          {formatCurrency(item.totalAmount)}
                        </td>
                        <td className={cn(td, 'text-right')}>
                          <button
                            type="button"
                            onClick={() => onOpenVoucherDetail(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            <Eye size={13} />
                            Xem
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot className={LEDGER_CLASS.foot}>
                <tr>
                  <td colSpan={6} className={cn(th, 'text-right')}>
                    TỔNG CHI PHÍ KHÔNG ĐƯỢC TRỪ TNDN (B4)
                  </td>
                  <td className={cn(th, num, 'font-bold')}>
                    {formatCurrency(search.trim() ? filteredTotal : report.totalNonDeductibleAmount)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </LedgerTable>
          </div>
        )}
      </TabState>
    </div>
  );
}
