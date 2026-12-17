'use client';

import React from 'react';
import dayjs from 'dayjs';
import { Ban, Info, Sparkles } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { AccountingRegime, ClosingCitInfo } from '@/types';
import { cn, formatCurrency, formatMoneyInput, onlyDigits } from '@/utils';
import { CLOSING_CIT_METRICS } from './closing.constants';

interface ClosingCitFormProps {
  cit: ClosingCitInfo;
  regime: AccountingRegime;
  /** Chữ số đã nhập; null = theo gợi ý */
  citText: string | null;
  error: string | null;
  editable: boolean;
  /** Số liệu đang được tính lại: làm mờ các số lũy kế */
  stale: boolean;
  /** Tồn kho / dở dang chưa có hóa đơn của kỳ (chỉ cảnh báo, không cộng B4) */
  inventoryWipNonDeductible: number;
  onChangeText: (value: string | null) => void;
}

/** Form trích thuế TNDN kỳ này (Nợ 8211 / Có 3334; TT133 Nợ 821): số gợi ý theo lũy kế, kế toán sửa được */
export function ClosingCitForm({
  cit,
  regime,
  citText,
  error,
  editable,
  stale,
  inventoryWipNonDeductible,
  onChangeText,
}: ClosingCitFormProps) {
  const expenseAccount = regime === 'tt133' ? '821' : '8211';
  const inputValue = formatMoneyInput(citText ?? String(cit.selectedAmount));

  return (
    <section className="space-y-3 rounded-block border border-slate-200/80 bg-white p-4" aria-label="Trích thuế TNDN">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-0.5">
          <h3 className="font-heading text-sm font-semibold text-slate-800">
            {`Trích thuế TNDN tạm tính (Nợ ${expenseAccount} / Có 3334)`}
          </h3>
          <p className="text-xs text-slate-500">
            {`Lũy kế từ ${dayjs(cit.ytdFromDate).format('DD/MM/YYYY')} (đầu năm tài chính) tới hết kỳ kết chuyển.`}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <Tag tone={FINANCE_BADGE_TONE_MAP.primary}>{`Thuế suất ${cit.ratePercent}%`}</Tag>
          <Tag tone={FINANCE_BADGE_TONE_MAP.info}>{`Quý ${cit.quarter} năm tài chính`}</Tag>
        </div>
      </div>

      <div
        className={cn(
          'flex items-start gap-2 rounded-control border px-3 py-2 text-xs',
          cit.isQuarterEnd ? 'border-primary/20 bg-primary/5 text-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600',
        )}
      >
        <Info size={14} className="mt-0.5 shrink-0 text-primary" />
        <span>
          {cit.isQuarterEnd
            ? 'Cuối quý: trích theo lũy kế — thuế ước tính từ đầu năm trừ số đã trích các kỳ trước.'
            : 'Không phải tháng cuối quý: mặc định không trích. Nhập số nếu doanh nghiệp trích theo tháng.'}
        </span>
      </div>

      <dl
        className={cn('grid grid-cols-1 gap-2 transition-opacity sm:grid-cols-2 lg:grid-cols-3', stale && 'opacity-50')}
        aria-busy={stale}
      >
        {CLOSING_CIT_METRICS.map((m) => (
          <div
            key={m.key}
            className={cn(
              'rounded-control border p-3',
              m.strong ? 'border-primary/30 bg-primary/5' : 'border-slate-200 bg-slate-50/70',
            )}
          >
            <dt className={cn('text-xs', m.strong ? 'font-semibold text-primary' : 'text-slate-600')}>{m.label}</dt>
            <dd
              className={cn(
                'mt-1 text-right font-mono text-base font-bold tabular-nums',
                m.strong ? 'text-primary' : 'text-slate-900',
              )}
            >
              {formatCurrency(cit[m.key])}
            </dd>
            <dd className="mt-0.5 text-right text-[11px] text-slate-400">{m.hint}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="w-full space-y-1 lg:max-w-xs">
          <label htmlFor="closing-cit-amount" className="text-xs font-medium text-slate-700">
            Số trích kỳ này
          </label>
          {editable ? (
            <input
              id="closing-cit-amount"
              type="text"
              inputMode="numeric"
              aria-invalid={error !== null}
              aria-describedby={error ? 'closing-cit-amount-error' : undefined}
              value={inputValue}
              onChange={(e) => onChangeText(onlyDigits(e.target.value))}
              className={cn(
                'h-11 w-full rounded-control border bg-white px-2.5 text-right font-mono text-sm tabular-nums outline-none focus:ring-2 lg:h-9',
                error ? 'border-red-300 text-red-600 focus:ring-red-200' : 'border-slate-200 text-slate-900 focus:ring-primary/20',
              )}
            />
          ) : (
            <p id="closing-cit-amount" className="text-right font-mono text-base font-semibold tabular-nums text-primary">
              {formatCurrency(cit.selectedAmount)}
            </p>
          )}
          {error && (
            <p id="closing-cit-amount-error" className="text-xs text-red-600">
              {error}
            </p>
          )}
          <p className="text-[11px] text-slate-500">
            {citText === null ? 'Đang dùng số gợi ý.' : 'Đã sửa tay, khác số gợi ý thì kế toán tự chịu trách nhiệm số liệu.'}
          </p>
        </div>
        {editable && (
          <div className="flex flex-wrap gap-2 lg:pt-5">
            <Button
              variant="outline"
              className="min-h-11 lg:min-h-0"
              disabled={citText === null}
              onClick={() => onChangeText(null)}
              icon={<Sparkles size={16} />}
            >
              Theo gợi ý
            </Button>
            <Button
              variant="outline"
              className="min-h-11 lg:min-h-0"
              disabled={citText === '0'}
              onClick={() => onChangeText('0')}
              icon={<Ban size={16} />}
            >
              Không trích kỳ này
            </Button>
          </div>
        )}
      </div>

      {!editable && <p className="text-xs text-slate-500">Cần quyền ghi sổ chứng từ để sửa số thuế trích.</p>}

      {inventoryWipNonDeductible > 0 && (
        <p className="rounded-control border border-sky-200 bg-sky-50/60 px-3 py-2 text-[11px] text-sky-900">
          {`Kỳ này có ${formatCurrency(inventoryWipNonDeductible)} tồn kho / dở dang chưa có hóa đơn hợp lệ: chỉ theo dõi, không cộng vào chi phí không được trừ cho tới khi kết chuyển giá vốn.`}
        </p>
      )}
    </section>
  );
}
