'use client';

import { RefreshCw, Scale } from 'lucide-react';
import { Alert } from '@/components';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { Button, TabState, Tag } from '@/components-remake';
import { FIXED_ASSET_RECONCILE_KIND_MAP } from '@/config/finance-fixed-asset';
import { useFixedAssetReconciliation } from '@/hooks/finance';
import { cn } from '@/utils/cn';
import { formatAssetAmount, formatAssetDate } from '@/utils/finance';

const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);

interface Props {
  /** Ngày chốt đối soát (YYYY-MM-DD); bỏ trống thì backend lấy hôm nay */
  asOfDate?: string;
  /** Có thì hiện nút mở hộp Số dư đầu kỳ ở dòng gợi ý */
  onOpenOpeningBalance?: () => void;
}

/**
 * Đối soát sổ TSCĐ với số dư sổ cái TK 211 / 212 / 213 / 214.
 * Dùng chung cho tab Tài sản cố định (Thiết lập) và tab Tài sản cố định (Báo cáo).
 */
export function FixedAssetReconcilePanel({ asOfDate, onOpenOpeningBalance }: Props) {
  const { data, isLoading, isError, isFetching, refetch } = useFixedAssetReconciliation({ asOfDate });
  const rows = data?.rows ?? [];
  const suggestions = data?.openingSuggestion ?? [];

  return (
    <section className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 flex-none items-center justify-center rounded-control bg-primary/5 text-primary">
            <Scale size={16} />
          </span>
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-semibold text-slate-900">
              Đối soát sổ TSCĐ với sổ cái (TK 211 / 212 / 213 / 214)
            </h3>
            {data && <p className="text-xs text-slate-500">Tại ngày {formatAssetDate(data.asOfDate)}</p>}
          </div>
          {data && (
            <Tag tone={data.hasDifference ? 'red' : 'green'}>{data.hasDifference ? 'Có chênh lệch' : 'Khớp sổ cái'}</Tag>
          )}
        </div>
        <Button
          variant="outline"
          iconOnly="mobile"
          icon={<RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />}
          onClick={() => refetch()}
        >
          Làm mới đối soát
        </Button>
      </div>

      <TabState
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        empty={rows.length === 0}
        emptyText="Chưa có tài sản hoặc số dư sổ cái nào để đối soát."
      >
        <div className="space-y-3">
          <LedgerTable caption="Đối soát sổ tài sản cố định với số dư sổ cái" cols={['w-[14%]', '', 'w-[20%]', 'w-[20%]', 'w-[20%]']} tableClassName="min-w-[40rem]">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th className={LEDGER_CLASS.th}>Tài khoản</th>
                <th className={LEDGER_CLASS.th}>Chỉ tiêu</th>
                <th className={NUM_TH}>Sổ TSCĐ</th>
                <th className={NUM_TH}>Sổ cái</th>
                <th className={NUM_TH}>Chênh lệch</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {rows.map((row) => (
                <tr key={`${row.accountCode}-${row.kind}`} className={cn(LEDGER_CLASS.row, row.difference !== 0 && 'bg-red-50/60')}>
                  <td className={cn(LEDGER_CLASS.td, 'min-w-40')}>
                    <span className="font-mono font-bold text-slate-900">{row.accountCode}</span>{' '}
                    <span className="text-slate-600">{row.accountName}</span>
                  </td>
                  <td className={cn(LEDGER_CLASS.td, 'whitespace-nowrap')}>
                    {FIXED_ASSET_RECONCILE_KIND_MAP[row.kind] ?? row.kind}
                  </td>
                  <td className={NUM_TD}>{formatAssetAmount(row.registerAmount)}</td>
                  <td className={NUM_TD}>{formatAssetAmount(row.ledgerAmount)}</td>
                  <td className={cn(NUM_TD, 'font-semibold', row.difference !== 0 ? 'text-red-700' : 'text-emerald-700')}>
                    {formatAssetAmount(row.difference)}
                  </td>
                </tr>
              ))}
            </tbody>
          </LedgerTable>

          {data?.hasDifference && (
            <Alert variant="warning" title="Sổ TSCĐ đang lệch sổ cái">
              Kiểm tra phiếu mua tài sản (Nợ TK 211) và số dư đầu kỳ của TK 211x / 214x. Đối soát chỉ cảnh báo, không chặn thao tác.
            </Alert>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-2 rounded-control border border-primary/20 bg-primary/5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-primary">
                  Số cần nhập ở Số dư đầu kỳ (cho tài sản có sẵn)
                </p>
                {onOpenOpeningBalance && (
                  <Button variant="outline" onClick={onOpenOpeningBalance}>
                    Mở Số dư đầu kỳ
                  </Button>
                )}
              </div>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {suggestions.map((s) => (
                  <li key={`${s.accountCode}-${s.kind}`} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-slate-700">
                      <span className="font-mono font-bold">{s.accountCode}</span>{' '}
                      {FIXED_ASSET_RECONCILE_KIND_MAP[s.kind] ?? s.kind}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">{formatAssetAmount(s.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data?.costIsCurrent && (
            <p className="text-xs text-slate-500">
              Nguyên giá lấy theo số liệu hiện hành; đối soát tại ngày quá khứ chỉ đúng khi chưa có điều chỉnh sau ngày đó.
            </p>
          )}
        </div>
      </TabState>
    </section>
  );
}
