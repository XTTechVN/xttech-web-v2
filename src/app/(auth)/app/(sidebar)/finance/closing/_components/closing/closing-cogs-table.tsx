'use client';

import React from 'react';
import dayjs from 'dayjs';
import { Sparkles } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { COGS_REASON_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { PROJECT_STATUS_MAP } from '@/config/project';
import type { CogsCandidate, ProjectStatus } from '@/types';
import { cn, formatCurrency, formatMoneyInput, onlyDigits } from '@/utils';
import { cogsAmountOf, cogsKey, cogsMax, type CogsOverrides } from './use-closing-preview';

interface ClosingCogsTableProps {
  candidates: CogsCandidate[];
  overrides: CogsOverrides | null;
  invalidKeys: Set<string>;
  editable: boolean;
  onChangeAmount: (projectId: number | null, amount: number) => void;
  onResetSuggested: () => void;
}

// Công trình, Mốc, Doanh thu kỳ, Số dư 154, Lý do gợi ý, Kết chuyển giá vốn
const COLS = ['', 'w-[13%]', 'w-[13%]', 'w-[15%]', 'w-[12%]', 'w-[22%]'];
const NUM_TH = cn(LEDGER_CLASS.th, LEDGER_CLASS.num);
const NUM_TD = cn(LEDGER_CLASS.td, LEDGER_CLASS.num);
const QUICK_BTN =
  'inline-flex min-h-11 cursor-pointer items-center rounded-control border border-slate-200 bg-white px-2 text-xs text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 lg:min-h-7';

const isProjectStatus = (value: string): value is ProjectStatus => value in PROJECT_STATUS_MAP;
const fmtDate = (value: string | null) => (value ? dayjs(value).format('DD/MM/YYYY') : null);

function ProjectCell({ c }: { c: CogsCandidate }) {
  if (c.projectId === null) {
    return <span className="italic text-slate-500">Không gắn công trình</span>;
  }
  const status = c.projectStatus && isProjectStatus(c.projectStatus) ? PROJECT_STATUS_MAP[c.projectStatus] : null;
  const name = c.projectName || `#${c.projectId}`;
  return (
    <div className="min-w-0 space-y-1">
      <p className="truncate" title={name}>
        {c.projectCode && <span className="mr-1.5 font-mono font-bold text-slate-900">{c.projectCode}</span>}
        <span className="text-slate-700">{name}</span>
      </p>
      {status && <Tag tone={FINANCE_BADGE_TONE_MAP[status.variant]}>{status.label}</Tag>}
    </div>
  );
}

function MilestoneCell({ c }: { c: CogsCandidate }) {
  const completed = fmtDate(c.completedDate);
  const signed = fmtDate(c.acceptanceSignedAt);
  if (!completed && !signed) return <span className="text-slate-400">—</span>;
  return (
    <div className="space-y-0.5 text-xs">
      {completed && <p>{`Hoàn thành ${completed}`}</p>}
      {signed && <p>{`Nghiệm thu ${signed}`}</p>}
    </div>
  );
}

function WipCell({ c }: { c: CogsCandidate }) {
  return (
    <div className="space-y-0.5">
      <p className={cn('font-semibold', c.wipBalance < 0 ? 'text-red-600' : 'text-slate-900')}>
        {formatCurrency(c.wipBalance)}
      </p>
      {c.wipNonDeductible !== 0 && (
        <p className="text-xs text-slate-500">
          {`Trừ thuế ${formatCurrency(c.wipDeductible)} · không trừ ${formatCurrency(c.wipNonDeductible)}`}
        </p>
      )}
    </div>
  );
}

function ReasonTag({ c }: { c: CogsCandidate }) {
  if (!c.reason) return <span className="text-slate-400">—</span>;
  const meta = COGS_REASON_MAP[c.reason];
  return (
    <span title={meta.label}>
      <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>
    </span>
  );
}

interface AmountInputProps {
  c: CogsCandidate;
  amount: number;
  invalid: boolean;
  editable: boolean;
  onChange: (amount: number) => void;
}

function AmountInput({ c, amount, invalid, editable, onChange }: AmountInputProps) {
  const max = cogsMax(c);
  if (!editable) {
    return <span className="block text-right font-mono font-semibold tabular-nums text-primary">{formatCurrency(amount)}</span>;
  }
  const label = `Giá vốn kết chuyển ${c.projectCode || c.projectName || 'không gắn công trình'}`;
  return (
    <div className="space-y-1">
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        aria-invalid={invalid}
        value={formatMoneyInput(String(amount))}
        onChange={(e) => {
          const digits = onlyDigits(e.target.value);
          onChange(digits === '' ? 0 : Number(digits));
        }}
        className={cn(
          'h-11 w-full rounded-control border bg-white px-2.5 text-right font-mono text-sm tabular-nums outline-none focus:ring-2 lg:h-9',
          invalid ? 'border-red-300 text-red-600 focus:ring-red-200' : 'border-slate-200 text-slate-900 focus:ring-primary/20',
        )}
      />
      {invalid && <p className="text-xs text-red-600">{`Vượt số dư 154 (${formatCurrency(max)})`}</p>}
      <div className="flex justify-end gap-1.5">
        <button type="button" className={QUICK_BTN} disabled={max <= 0} onClick={() => onChange(max)}>
          Toàn bộ
        </button>
        <button type="button" className={QUICK_BTN} onClick={() => onChange(0)}>
          0
        </button>
      </div>
    </div>
  );
}

/** Bảng chọn giá vốn 154 -> 632 theo công trình: hệ thống gợi ý, kế toán sửa số được */
export function ClosingCogsTable({
  candidates,
  overrides,
  invalidKeys,
  editable,
  onChangeAmount,
  onResetSuggested,
}: ClosingCogsTableProps) {
  const total = candidates.reduce((sum, c) => sum + cogsAmountOf(c, overrides), 0);
  const rowProps = (c: CogsCandidate): AmountInputProps => ({
    c,
    amount: cogsAmountOf(c, overrides),
    invalid: invalidKeys.has(cogsKey(c.projectId)),
    editable,
    onChange: (amount) => onChangeAmount(c.projectId, amount),
  });

  return (
    <section className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4" aria-label="Giá vốn công trình">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5">
          <h3 className="font-heading text-sm font-semibold text-slate-800">Kết chuyển giá vốn công trình (154 → 632)</h3>
          <p className="text-xs text-slate-500">
            {editable
              ? 'Hệ thống gợi ý theo công trình đã hoàn thành, bàn giao hoặc nghiệm thu. Sửa số để kết chuyển một phần hoặc bỏ qua công trình.'
              : 'Số giá vốn hệ thống gợi ý. Cần quyền ghi sổ chứng từ để sửa.'}
          </p>
        </div>
        {editable && candidates.length > 0 && (
          <Button variant="outline" className="shrink-0" disabled={overrides === null} onClick={onResetSuggested} icon={<Sparkles size={16} />}>
            Theo gợi ý
          </Button>
        )}
      </div>

      {candidates.length === 0 ? (
        <p className="rounded-control bg-slate-50 px-3 py-3 text-center text-sm text-slate-500">Không có công trình còn dở dang</p>
      ) : (
        <>
          <LedgerTable caption="Giá vốn công trình" cols={COLS} className="hidden lg:block">
            <thead className={LEDGER_CLASS.head}>
              <tr>
                <th className={LEDGER_CLASS.th}>Công trình</th>
                <th className={LEDGER_CLASS.th}>Mốc</th>
                <th className={NUM_TH}>Doanh thu kỳ</th>
                <th className={NUM_TH}>Số dư 154</th>
                <th className={LEDGER_CLASS.th}>Lý do gợi ý</th>
                <th className={NUM_TH}>Kết chuyển giá vốn</th>
              </tr>
            </thead>
            <tbody className={LEDGER_CLASS.body}>
              {candidates.map((c) => (
                <tr key={cogsKey(c.projectId)} className={cn(LEDGER_CLASS.row, 'align-top')}>
                  <td className={LEDGER_CLASS.td}>
                    <ProjectCell c={c} />
                  </td>
                  <td className={LEDGER_CLASS.td}>
                    <MilestoneCell c={c} />
                  </td>
                  <td className={NUM_TD}>{formatCurrency(c.revenueInPeriod)}</td>
                  <td className={cn(NUM_TD, 'whitespace-normal')}>
                    <WipCell c={c} />
                  </td>
                  <td className={LEDGER_CLASS.td}>
                    <ReasonTag c={c} />
                  </td>
                  <td className={LEDGER_CLASS.td}>
                    <AmountInput {...rowProps(c)} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className={LEDGER_CLASS.foot}>
              <tr>
                <td className="px-3 py-2.5" colSpan={5}>
                  Tổng giá vốn kết chuyển
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatCurrency(total)}</td>
              </tr>
            </tfoot>
          </LedgerTable>

          <ul className="space-y-2 lg:hidden">
            {candidates.map((c) => (
              <li key={cogsKey(c.projectId)} className="space-y-2 rounded-control border border-slate-200/80 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <ProjectCell c={c} />
                  <ReasonTag c={c} />
                </div>
                <MilestoneCell c={c} />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-slate-500">Doanh thu kỳ</p>
                    <p className="font-mono tabular-nums text-slate-700">{formatCurrency(c.revenueInPeriod)}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="font-body text-xs text-slate-500">Số dư 154</p>
                    <WipCell c={c} />
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-xs text-slate-500">Kết chuyển giá vốn</p>
                  <AmountInput {...rowProps(c)} />
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between rounded-control border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-semibold text-primary lg:hidden">
            <span>Tổng giá vốn kết chuyển</span>
            <span className="font-mono tabular-nums">{formatCurrency(total)}</span>
          </div>
        </>
      )}
    </section>
  );
}
