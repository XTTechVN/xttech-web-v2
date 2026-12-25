'use client';

import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { DateTimeField, TabState } from '@/components-remake';
import { Input } from '@/components';
import { getBankStatementSummary } from '@/actions/finance/bank-statement';
import { useCan, useDebounce } from '@/hooks';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { BankStatementBucket, BankStatementSummary } from '@/types';
import { formatDay, formatSigned, STATEMENT_QUERY_KEY } from './statement.utils';

const parseBalance = (text: string): number | undefined => {
  const digits = text.replace(/\D/g, '');
  if (!digits) return undefined;
  return (text.trim().startsWith('-') ? -1 : 1) * Number(digits);
};

const formatBalanceText = (text: string) => {
  const sign = text.trim().startsWith('-') ? '-' : '';
  const digits = text.replace(/\D/g, '');
  return digits ? `${sign}${Number(digits).toLocaleString('vi-VN')}` : sign;
};

function Row({ label, value, hint, strong }: { label: string; value: React.ReactNode; hint?: string; strong?: boolean }) {
  return (
    <tr className={cn(strong && 'bg-slate-50 font-semibold text-slate-900')}>
      <th scope="row" className={cn('px-3 py-2 text-left font-normal', strong && 'font-semibold')}>
        {label}
        {hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}
      </th>
      <td className="whitespace-nowrap px-3 py-2 text-right font-mono tabular-nums">{value}</td>
    </tr>
  );
}

const bankHint = (bucket: BankStatementBucket) => `${bucket.count} dòng sao kê`;
const bookHint = (bucket: BankStatementBucket) => `${bucket.count} chứng từ`;
const money = (value: number | null) => (value === null ? 'Chưa tính được' : formatCurrency(value));

function SummaryTable({ data, asOfDate }: { data: BankStatementSummary; asOfDate: string }) {
  const unexplained = data.unexplainedAmount;
  return (
    <table className="w-full text-sm text-slate-600">
      <caption className="sr-only">Bảng đối chiếu số dư sổ kế toán và sao kê ngân hàng</caption>
      <tbody className="divide-y divide-slate-100">
        <Row strong label={`Số dư sổ kế toán đến ${formatDay(asOfDate)}`} value={formatCurrency(data.bookBalance)} />
        <Row label="(+) Ngân hàng đã thu, sổ chưa ghi" hint={bankHint(data.bankInNotInBook)} value={formatCurrency(data.bankInNotInBook.amount)} />
        <Row label="(-) Ngân hàng đã chi, sổ chưa ghi" hint={bankHint(data.bankOutNotInBook)} value={formatCurrency(data.bankOutNotInBook.amount)} />
        <Row label="(+) Sổ đã chi, ngân hàng chưa trừ" hint={bookHint(data.bookOutNotInBank)} value={formatCurrency(data.bookOutNotInBank.amount)} />
        <Row label="(-) Sổ đã thu, ngân hàng chưa ghi" hint={bookHint(data.bookInNotInBank)} value={formatCurrency(data.bookInNotInBank.amount)} />
        <Row
          label="(+) Chênh lệch đầu kỳ"
          hint={`Ngân hàng ${money(data.openingBankBalance)}, sổ ${formatCurrency(data.openingBookBalance)}`}
          value={money(data.openingDifference)}
        />
        <Row label="(+) Khớp với chứng từ ghi sổ trước kỳ sao kê" value={formatSigned(data.matchedBeforeStartAmount)} />
        <Row
          label="(+) Chưa giải thích được"
          hint={
            data.openingDifference === null
              ? 'Gồm cả chênh lệch đầu kỳ vì tệp không có số dư'
              : unexplained
                ? 'Có thể còn thiếu một đoạn sao kê'
                : undefined
          }
          value={
            <span className={cn(unexplained ? 'font-semibold text-red-600' : undefined)}>{money(unexplained)}</span>
          }
        />
        <Row strong label="(=) Số dư trên sao kê" value={money(data.bankBalance)} />
        <Row
          strong
          label="Chênh lệch sao kê so với sổ"
          value={
            <span className={data.difference === 0 ? 'text-emerald-700' : 'text-amber-700'}>
              {data.difference === null ? 'Chưa tính được' : formatSigned(data.difference)}
            </span>
          }
        />
      </tbody>
    </table>
  );
}

export function StatementSummary({ bankAccountId, today }: { bankAccountId: number; today: string }) {
  const { can } = useCan();
  const [asOfDate, setAsOfDate] = useState(today);
  const [balanceText, setBalanceText] = useState('');
  const bankBalance = parseBalance(useDebounce(balanceText, 500));

  const query = useQuery({
    queryKey: [...STATEMENT_QUERY_KEY, 'summary', bankAccountId, asOfDate, bankBalance ?? null],
    queryFn: () => getBankStatementSummary({ bankAccountId, asOfDate, bankBalance }),
    enabled: can('finance:read') && Boolean(asOfDate),
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  return (
    <section className="rounded-block border border-slate-200/80 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 p-3 md:flex-row md:items-end">
        <h3 className="flex-1 font-heading text-base font-semibold text-slate-900">Đối chiếu số dư</h3>
        <DateTimeField label="Tính đến ngày" value={asOfDate} onChange={setAsOfDate} className="md:w-44" />
        <Input
          label="Số dư sao kê (gõ tay nếu cần)"
          inputMode="numeric"
          value={balanceText}
          onChange={(e) => setBalanceText(formatBalanceText(e.target.value))}
          placeholder="Để trống: lấy trong tệp"
          className="text-right tabular-nums"
        />
      </div>
      <TabState
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => void query.refetch()}
        empty={!data}
        emptyText="Chọn ngày để xem đối chiếu."
      >
        {data && (
          <>
            {data.startDate === null && (
              <p className="px-3 pt-3 text-sm text-slate-500">Không có dòng sao kê nào đến ngày đã chọn.</p>
            )}
            <SummaryTable data={data} asOfDate={asOfDate} />
            <p className="px-3 py-2 text-xs text-slate-500">
              {data.startDate && `Sao kê bắt đầu từ ${formatDay(data.startDate)}. `}
              {data.bankBalanceSource === 'manual' && 'Số dư sao kê đang lấy theo số bạn gõ. '}
              {data.bankBalanceSource === 'file' && 'Số dư sao kê lấy từ tệp. '}
              {data.ignoredCount > 0 &&
                `Đang bỏ qua ${data.ignoredCount} dòng (${formatCurrency(data.ignoredAmount)}), vẫn tính trong phần sổ chưa ghi.`}
            </p>
          </>
        )}
      </TabState>
    </section>
  );
}
