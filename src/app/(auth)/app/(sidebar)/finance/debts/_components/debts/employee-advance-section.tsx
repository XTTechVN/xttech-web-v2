'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Users } from 'lucide-react';
import { Alert } from '@/components';
import { SearchField, TabState, Tag } from '@/components-remake';
import { getGeneralLedgerReport, getVouchers } from '@/actions';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { formatCurrency, getErrorMessage, includesSearchText } from '@/utils';
import { cn } from '@/utils/cn';
import { EmployeeAdvanceVoucherList } from './employee-advance-voucher-list';

interface EmployeeAdvanceSectionProps {
  refreshSignal?: number;
  onOpenVoucherDetail: (voucherId: number) => void;
}

interface EmployeeBalanceRow {
  employeeName: string;
  advanceTotal: number;
  settledTotal: number;
  remainingBalance: number;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
// Nhân viên / Đội thợ (phần còn lại), Đã tạm ứng, Đã hoàn ứng, Còn phải thu hồi
const COLS = ['', 'w-[20%]', 'w-[20%]', 'w-[22%]'];

export function EmployeeAdvanceSection({
  refreshSignal = 0,
  onOpenVoucherDetail,
}: EmployeeAdvanceSectionProps) {
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance-employee-advance-141', refreshSignal],
    queryFn: async () => {
      const fromDate = dayjs().startOf('year').format('YYYY-MM-DD');
      const toDate = dayjs().format('YYYY-MM-DD');
      const [vRes, glRes] = await Promise.all([
        getVouchers({ partnerType: 'employee', limit: 200 }),
        getGeneralLedgerReport({
          accountCode: '141',
          fromDate,
          toDate,
          reportViewMode: 'all',
        }).catch(() => null),
      ]);
      return {
        vouchers: vRes.items || [],
        ledgerEntries: glRes?.items || [],
      };
    },
  });

  const employeeSummaryRows = useMemo<EmployeeBalanceRow[]>(() => {
    const entries = data?.ledgerEntries || [];
    const map = new Map<string, EmployeeBalanceRow>();
    for (const entry of entries) {
      const name = entry.partnerName || 'Nhân viên chưa gán tên';
      const cur = map.get(name) || { employeeName: name, advanceTotal: 0, settledTotal: 0, remainingBalance: 0 };
      cur.advanceTotal += entry.debitAmount;
      cur.settledTotal += entry.creditAmount;
      cur.remainingBalance = cur.advanceTotal - cur.settledTotal;
      map.set(name, cur);
    }
    return Array.from(map.values()).filter(
      (r) => !search.trim() || includesSearchText(r.employeeName, search),
    );
  }, [data?.ledgerEntries, search]);

  const filteredVouchers = useMemo(() => {
    const list = data?.vouchers || [];
    return list.filter(
      (v) =>
        !search.trim() ||
        includesSearchText(v.voucherNo, search) ||
        includesSearchText(v.contactName || v.partnerName, search) ||
        includesSearchText(v.description, search),
    );
  }, [data?.vouchers, search]);

  const totals = useMemo(
    () =>
      employeeSummaryRows.reduce(
        (acc, r) => ({
          advance: acc.advance + r.advanceTotal,
          settled: acc.settled + r.settledTotal,
          remaining: acc.remaining + r.remainingBalance,
        }),
        { advance: 0, settled: 0, remaining: 0 },
      ),
    [employeeSummaryRows],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchField
          label="Tìm tạm ứng nhân viên"
          placeholder="Tìm nhân viên, đội thợ, số chứng từ 141..."
          value={search}
          onChange={setSearch}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="teal">{`Còn nợ tạm ứng 141: ${formatCurrency(totals.remaining)}`}</Tag>
        <Tag>100% Sổ Tài chính</Tag>
      </div>

      {isError && (
        <Alert variant="danger" title="Không thể tải dữ liệu tạm ứng TK 141">
          {getErrorMessage(error)}
        </Alert>
      )}

      <TabState
        loading={isLoading}
        error={isError && !data}
        onRetry={() => refetch()}
        empty={false}
        emptyText=""
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="min-w-0 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users size={16} className="text-primary" />
              Tổng hợp Tạm ứng / Hoàn ứng theo Nhân viên (TK 141)
            </h3>
            {employeeSummaryRows.length === 0 ? (
              <p className="rounded-block border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
                Chưa có bút toán ghi sổ TK 141 trong năm hiện tại.
              </p>
            ) : (
              <LedgerTable caption="Tổng hợp tạm ứng, hoàn ứng theo nhân viên" cols={COLS} tableClassName="min-w-[44rem]">
                <thead className={LEDGER_CLASS.head}>
                  <tr>
                    <th className={LEDGER_CLASS.th}>Nhân viên / Đội thợ</th>
                    <th className={NUM_TH}>Đã tạm ứng</th>
                    <th className={NUM_TH}>Đã hoàn ứng</th>
                    <th className={NUM_TH}>Còn phải thu hồi</th>
                  </tr>
                </thead>
                <tbody className={LEDGER_CLASS.body}>
                  {employeeSummaryRows.map((row) => (
                    <tr key={row.employeeName} className={LEDGER_CLASS.row}>
                      <td className={cn(LEDGER_CLASS.td, 'font-medium text-slate-900')}>{row.employeeName}</td>
                      <td className={NUM_TD}>{formatCurrency(row.advanceTotal)}</td>
                      <td className={cn(NUM_TD, 'text-emerald-700')}>{formatCurrency(row.settledTotal)}</td>
                      <td className={cn(NUM_TD, 'font-bold text-primary')}>{formatCurrency(row.remainingBalance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className={LEDGER_CLASS.foot}>
                  <tr>
                    <td className={LEDGER_CLASS.th}>TỔNG CỘNG TK 141</td>
                    <td className={NUM_TH}>{formatCurrency(totals.advance)}</td>
                    <td className={NUM_TH}>{formatCurrency(totals.settled)}</td>
                    <td className={NUM_TH}>{formatCurrency(totals.remaining)}</td>
                  </tr>
                </tfoot>
              </LedgerTable>
            )}
          </section>

          <EmployeeAdvanceVoucherList
            vouchers={filteredVouchers}
            onOpenVoucherDetail={onOpenVoucherDetail}
          />
        </div>
      </TabState>
    </div>
  );
}
