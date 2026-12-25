'use client';

import { DataTable, Tag, type Column } from '@/components-remake';
import { MONEY_COL } from '@/components/finance/shared';
import { BANK_LINE_STATUS_MAP } from '@/config/finance-bank-statement';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import type { BankStatementLine } from '@/types';
import { formatDay, formatSigned } from './statement.utils';

const amountClass = (line: BankStatementLine) =>
  cn('font-mono font-semibold tabular-nums', line.amount > 0 ? 'text-emerald-700' : 'text-rose-600');

function StatusTag({ line }: { line: BankStatementLine }) {
  const meta = BANK_LINE_STATUS_MAP[line.status];
  return <Tag tone={meta.tone}>{meta.label}</Tag>;
}

const matchText = (line: BankStatementLine) =>
  line.status === 'ignored' ? line.ignoredReason : line.matches.map((m) => m.voucherNo).join(', ');

const columns: Column<BankStatementLine>[] = [
  {
    key: 'date',
    header: 'Ngày',
    colClassName: 'w-[12%]',
    render: (l) => <span className="whitespace-nowrap">{formatDay(l.txnDate)}</span>,
  },
  {
    key: 'content',
    header: 'Nội dung / Chứng từ đã ghép',
    render: (l) => (
      <div className="flex flex-col gap-0.5">
        <span className="line-clamp-2 text-slate-800 [overflow-wrap:anywhere]" title={l.description}>
          {l.description}
        </span>
        {l.bankReference && <span className="truncate font-mono text-xs text-slate-500">{l.bankReference}</span>}
        {matchText(l) && <span className="truncate text-xs text-slate-500">{matchText(l)}</span>}
      </div>
    ),
  },
  {
    key: 'amount',
    header: 'Số tiền',
    colClassName: 'w-[18%]',
    className: MONEY_COL,
    render: (l) => <span className={amountClass(l)}>{formatSigned(l.amount)}</span>,
  },
  {
    key: 'balance',
    header: 'Số dư',
    wide: true,
    colClassName: 'w-[18%]',
    className: MONEY_COL,
    render: (l) => (l.balanceAfter === null ? '---' : formatCurrency(l.balanceAfter)),
  },
  {
    key: 'status',
    header: 'Trạng thái',
    colClassName: 'w-[13%]',
    render: (l) => <StatusTag line={l} />,
  },
];

export function StatementLines({ lines, onOpen }: { lines: BankStatementLine[]; onOpen: (line: BankStatementLine) => void }) {
  return (
    <DataTable
      caption="Các dòng sao kê. Bấm vào một dòng để ghép chứng từ."
      rows={lines}
      rowKey={(l) => l.id}
      columns={columns}
      tableClassName="min-w-[52rem]"
      onOpen={onOpen}
      card={(l) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">{formatDay(l.txnDate)}</span>
            <StatusTag line={l} />
          </div>
          <span className="text-sm text-slate-800 [overflow-wrap:anywhere]">{l.description}</span>
          {matchText(l) && <span className="text-xs text-slate-500">{matchText(l)}</span>}
          <span className={cn('text-right text-sm', amountClass(l))}>{formatSigned(l.amount)}</span>
        </div>
      )}
    />
  );
}
