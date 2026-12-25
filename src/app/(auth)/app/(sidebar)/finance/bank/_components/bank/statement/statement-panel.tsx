'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { History, Upload } from 'lucide-react';
import { Button, FilterDrawer, SearchField, Select, TabState } from '@/components-remake';
import { getBankStatementLines } from '@/actions/finance/bank-statement';
import { DateRangeFields } from '@/components/finance/shared';
import { BANK_LINE_STATUS_OPTIONS } from '@/config/finance-bank-statement';
import { useCan, useDebounce } from '@/hooks';
import { useLocalToday } from '@/hooks/use-local-today';
import type { BankAccount, BankStatementLine, BankStatementLineStatus } from '@/types';
import { ImportDrawer } from './import-drawer';
import { ImportsDrawer } from './imports-drawer';
import { MatchDrawer } from './match-drawer';
import { Pager } from './pager';
import { StatementLines } from './statement-lines';
import { StatementSummary } from './statement-summary';
import { STATEMENT_QUERY_KEY } from './statement.utils';

const PAGE_SIZE = 50;
const EMPTY_RANGE = { fromDate: '', toDate: '' };

interface StatementPanelProps {
  banks: BankAccount[];
  selectedBankId: number | null;
  onSelectBankId: (bankId: number | null) => void;
}

export function StatementPanel({ banks, selectedBankId, onSelectBankId }: StatementPanelProps) {
  const bank = banks.find((b) => b.id === selectedBankId) ?? banks[0];
  if (!bank) return null;
  return (
    <div className="space-y-3">
      <div className="md:max-w-md">
        <Select
          label="Tài khoản ngân hàng đối chiếu"
          value={String(bank.id)}
          options={banks.map((b) => ({ value: String(b.id), label: `${b.bankCode} - ${b.accountNumber}` }))}
          onChange={(value) => onSelectBankId(Number(value))}
        />
      </div>
      <StatementAccount key={bank.id} bank={bank} />
    </div>
  );
}

function StatementAccount({ bank }: { bank: BankAccount }) {
  const { can } = useCan();
  const today = useLocalToday();
  const [searchText, setSearchText] = useState('');
  const search = useDebounce(searchText.trim(), 500);
  const [status, setStatus] = useState('');
  const [range, setRange] = useState(EMPTY_RANGE);
  // Đổi bộ lọc thì về trang đầu
  const filterKey = `${search}|${status}|${range.fromDate}|${range.toDate}`;
  const [page, setPage] = useState({ key: filterKey, offset: 0 });
  const offset = page.key === filterKey ? page.offset : 0;
  const [openLine, setOpenLine] = useState<BankStatementLine | null>(null);
  const [importing, setImporting] = useState(false);
  const [history, setHistory] = useState(false);

  const query = useQuery({
    queryKey: [...STATEMENT_QUERY_KEY, 'lines', bank.id, filterKey, offset],
    queryFn: () =>
      getBankStatementLines({
        bankAccountId: bank.id,
        search: search || undefined,
        status: (status || undefined) as BankStatementLineStatus | undefined,
        fromDate: range.fromDate || undefined,
        toDate: range.toDate || undefined,
        offset,
        limit: PAGE_SIZE,
      }),
    enabled: can('finance:read'),
    placeholderData: keepPreviousData,
  });
  const lines = query.data?.items ?? [];
  const filtered = Boolean(search || status || range.fromDate || range.toDate);
  const canImport = can('finance_voucher:create');

  return (
    <div className="space-y-3">
      <StatementSummary bankAccountId={bank.id} today={today} />

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-2">
          <SearchField label="Tìm dòng sao kê" placeholder="Tìm nội dung, mã giao dịch..." value={searchText} onChange={setSearchText} />
          <FilterDrawer
            groups={[{ key: 'status', label: 'Trạng thái', options: BANK_LINE_STATUS_OPTIONS }]}
            value={{ status }}
            onChange={(value) => setStatus(value.status || '')}
            extra={{
              node: (
                <DateRangeFields
                  fromDate={range.fromDate}
                  toDate={range.toDate}
                  onChange={setRange}
                  fromLabel="Giao dịch từ"
                  toLabel="Giao dịch đến"
                  showPresets
                />
              ),
              count: range.fromDate || range.toDate ? 1 : 0,
              onReset: () => setRange(EMPTY_RANGE),
            }}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<History size={16} />} onClick={() => setHistory(true)} className="flex-1 md:flex-none">
            Các lần nhập
          </Button>
          {canImport && (
            <Button icon={<Upload size={16} />} onClick={() => setImporting(true)} className="flex-1 md:flex-none">
              Nhập sao kê
            </Button>
          )}
        </div>
      </div>

      <TabState
        loading={query.isLoading}
        error={query.isError && lines.length === 0}
        onRetry={() => void query.refetch()}
        empty={lines.length === 0}
        emptyText={filtered ? 'Không có dòng nào khớp bộ lọc.' : 'Chưa có dòng sao kê. Bấm "Nhập sao kê" để tải tệp Excel hoặc CSV.'}
      >
        <StatementLines lines={lines} onOpen={setOpenLine} />
      </TabState>
      <Pager offset={offset} limit={PAGE_SIZE} total={query.data?.meta.total ?? 0} onChange={(next) => setPage({ key: filterKey, offset: next })} />

      <MatchDrawer bank={bank} line={openLine} onClose={() => setOpenLine(null)} />
      <ImportDrawer bank={bank} isOpen={importing} onClose={() => setImporting(false)} />
      <ImportsDrawer bankAccountId={bank.id} isOpen={history} onClose={() => setHistory(false)} />
    </div>
  );
}
