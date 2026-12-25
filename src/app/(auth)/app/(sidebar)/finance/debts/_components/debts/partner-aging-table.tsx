'use client';

import React, { useMemo } from 'react';
import { BookOpen, FileCheck } from 'lucide-react';
import { Button } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { ArApAgingItem } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';

interface PartnerAgingTableProps {
  items: ArApAgingItem[];
  onSelectPartner: (partner: ArApAgingItem) => void;
  /** Trả `undefined` thì dòng đó không có nút biên bản đối chiếu */
  getConfirmAction?: (partner: ArApAgingItem) => (() => void) | undefined;
}

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
const FOOT_NUM = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
// Đối tượng (phần còn lại), Tổng Nợ, Tổng Có, Số dư, Trong hạn, 1-30, 31-60, 61-90, > 90, Sổ CT
const COLS = ['', 'w-[10%]', 'w-[10%]', 'w-[10%]', 'w-[9%]', 'w-[9%]', 'w-[9%]', 'w-[9%]', 'w-[9%]', 'w-[6%]'];

export function PartnerAgingTable({
  items,
  onSelectPartner,
  getConfirmAction,
}: PartnerAgingTableProps) {
  const totals = useMemo(
    () =>
      items.reduce(
        (acc, item) => ({
          debit: acc.debit + item.totalDebit,
          credit: acc.credit + item.totalCredit,
          net: acc.net + item.netBalance,
          current: acc.current + item.currentAmount,
          d30: acc.d30 + item.overdue1To30,
          d60: acc.d60 + item.overdue31To60,
          d90: acc.d90 + item.overdue61To90,
          over90: acc.over90 + item.overdueOver90,
        }),
        { debit: 0, credit: 0, net: 0, current: 0, d30: 0, d60: 0, d90: 0, over90: 0 },
      ),
    [items],
  );

  return (
    <LedgerTable caption="Báo cáo tuổi nợ theo đối tượng" cols={COLS} tableClassName="min-w-[84rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th className={LEDGER_CLASS.th}>Đối tượng</th>
          <th className={NUM_TH}>Tổng Nợ</th>
          <th className={NUM_TH}>Tổng Có</th>
          <th className={NUM_TH}>Số dư hiện tại</th>
          <th className={NUM_TH}>Trong hạn</th>
          <th className={NUM_TH}>1-30 ngày</th>
          <th className={NUM_TH}>31-60 ngày</th>
          <th className={NUM_TH}>61-90 ngày</th>
          <th className={NUM_TH}>&gt; 90 ngày</th>
          <th className={cn(LEDGER_CLASS.th, 'text-right')}>Sổ CT</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {items.map((item) => {
          const onConfirm = getConfirmAction?.(item);
          return (
          <tr key={`${item.partnerType}-${item.partnerId}`} className={LEDGER_CLASS.row}>
            <td className={cn(LEDGER_CLASS.td, 'min-w-44')}>
              <div className="font-semibold text-slate-900">{item.partnerName}</div>
              <div className="text-xs text-slate-500">
                {item.partnerCode ? `${item.partnerCode} • ` : ''}
                {item.partnerPhone || 'Chưa có SĐT'}
              </div>
            </td>
            <td className={NUM_TD}>{formatCurrency(item.totalDebit)}</td>
            <td className={NUM_TD}>{formatCurrency(item.totalCredit)}</td>
            <td className={cn(NUM_TD, 'font-bold text-primary')}>{formatCurrency(item.netBalance)}</td>
            <td className={NUM_TD}>{formatCurrency(item.currentAmount)}</td>
            <td className={cn(NUM_TD, 'text-amber-700')}>{formatCurrency(item.overdue1To30)}</td>
            <td className={cn(NUM_TD, 'text-orange-700')}>{formatCurrency(item.overdue31To60)}</td>
            <td className={cn(NUM_TD, 'text-rose-600')}>{formatCurrency(item.overdue61To90)}</td>
            <td className={cn(NUM_TD, 'font-semibold text-rose-700')}>{formatCurrency(item.overdueOver90)}</td>
            <td className={cn(LEDGER_CLASS.td, 'text-right')}>
              <Button variant="ghost" icon={<BookOpen size={16} />} onClick={() => onSelectPartner(item)}>
                Chi tiết
              </Button>
              {onConfirm && (
                <Button variant="ghost" icon={<FileCheck size={16} />} onClick={onConfirm}>
                  Biên bản đối chiếu
                </Button>
              )}
            </td>
          </tr>
          );
        })}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td className={LEDGER_CLASS.th}>{`Tổng cộng (${items.length})`}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.debit)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.credit)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.net)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.current)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.d30)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.d60)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.d90)}</td>
          <td className={FOOT_NUM}>{formatCurrency(totals.over90)}</td>
          <td />
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
