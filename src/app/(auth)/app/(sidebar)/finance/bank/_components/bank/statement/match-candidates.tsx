'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SearchField, Select, TabState, Tag } from '@/components-remake';
import { getBankStatementCandidates } from '@/actions/finance/bank-statement';
import {
  BANK_BLOCKED_REASON_MAP,
  BANK_CANDIDATE_DEFAULT_DAYS,
  BANK_CANDIDATE_MAX_DAYS,
} from '@/config/finance-bank-statement';
import { useCan, useDebounce } from '@/hooks';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { BankStatementCandidate } from '@/types';
import { VoucherStatusTag } from './match-selected';
import { Pager } from './pager';
import { formatDay, STATEMENT_QUERY_KEY } from './statement.utils';
import { pickedKey } from './use-match-selection';

const PAGE_SIZE = 50;
const DAY_OPTIONS = [BANK_CANDIDATE_DEFAULT_DAYS, 15, 30, BANK_CANDIDATE_MAX_DAYS].map((d) => ({
  value: String(d),
  label: `Lệch tối đa ${d} ngày`,
}));

interface MatchCandidatesProps {
  lineId: number;
  isPicked: (key: string) => boolean;
  /** Đã đủ số chứng từ tối đa */
  full: boolean;
  onToggle: (candidate: BankStatementCandidate) => void;
}

export function MatchCandidates({ lineId, isPicked, full, onToggle }: MatchCandidatesProps) {
  const { can } = useCan();
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 500);
  const [days, setDays] = useState(BANK_CANDIDATE_DEFAULT_DAYS);
  const [offset, setOffset] = useState(0);

  const query = useQuery({
    queryKey: [...STATEMENT_QUERY_KEY, 'candidates', lineId, days, search, offset],
    queryFn: () =>
      getBankStatementCandidates(lineId, { days, search: search || undefined, offset, limit: PAGE_SIZE }),
    enabled: can('finance:read'),
    placeholderData: keepPreviousData,
  });
  const items = query.data?.items ?? [];

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 md:flex-row md:items-end">
        <SearchField
          label="Tìm chứng từ để ghép"
          placeholder="Tìm số chứng từ, đối tác, nội dung..."
          value={searchText}
          onChange={(value) => {
            setSearchText(value);
            setOffset(0);
          }}
        />
        <div className="md:w-48">
          <Select
            label="Khoảng ngày"
            labelClassName="sr-only"
            value={String(days)}
            options={DAY_OPTIONS}
            onChange={(value) => {
              setDays(Number(value));
              setOffset(0);
            }}
          />
        </div>
      </div>
      <TabState
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => void query.refetch()}
        empty={items.length === 0}
        emptyText="Không tìm thấy chứng từ phù hợp. Thử nới khoảng ngày hoặc lập chứng từ mới."
      >
        <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
          {items.map((c) => {
            const key = pickedKey(c);
            const checked = isPicked(key);
            const disabled = !checked && (full || !c.selectable || c.remainingAmount <= 0);
            return (
              <li key={key}>
                <label className={cn('flex min-h-11 gap-3 p-2', disabled ? 'opacity-60' : 'cursor-pointer hover:bg-slate-50')}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => onToggle(c)}
                    className="mt-1 size-4 flex-none accent-primary"
                  />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{c.voucherNo}</span>
                      <span className="text-xs text-slate-500">{formatDay(c.postingDate)}</span>
                      <Tag tone={c.direction === 'in' ? 'green' : 'amber'}>{c.direction === 'in' ? 'Tiền vào' : 'Tiền ra'}</Tag>
                      <VoucherStatusTag status={c.voucherStatus} />
                    </span>
                    <span className="block text-xs text-slate-600 [overflow-wrap:anywhere]">
                      {[c.partnerName, c.description].filter(Boolean).join(' - ')}
                    </span>
                    {c.blockedReason && (
                      <span className="block text-xs text-red-600">{BANK_BLOCKED_REASON_MAP[c.blockedReason]}</span>
                    )}
                  </span>
                  <span className="flex-none text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatCurrency(c.remainingAmount)}
                    {c.remainingAmount !== c.amount && (
                      <span className="block text-xs font-normal text-slate-500">/ {formatCurrency(c.amount)}</span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </TabState>
      <Pager offset={offset} limit={PAGE_SIZE} total={query.data?.meta.total ?? 0} onChange={setOffset} />
    </div>
  );
}
