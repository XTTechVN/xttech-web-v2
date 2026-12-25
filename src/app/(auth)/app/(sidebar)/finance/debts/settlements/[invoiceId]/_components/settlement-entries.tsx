'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Tag } from '@/components-remake';
import type { SettlementEntry, SettlementPreview } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import dayjs from 'dayjs';

const PART_LABEL: Record<SettlementEntry['voucherPart'], string> = {
  invoice: 'Chứng từ hóa đơn',
  goods: 'Chứng từ hàng',
  reversal: 'Chứng từ đảo',
};

const day = (value: string | null) => (value ? dayjs(value).format('DD/MM/YYYY') : null);

/** Danh sách bút toán, nhóm theo chứng từ */
type EntrySource = Pick<SettlementPreview, 'entries' | 'invoicePostingDate' | 'goodsPostingDate'>;

export function EntryList({ preview }: { preview: EntrySource }) {
  const parts = (Object.keys(PART_LABEL) as SettlementEntry['voucherPart'][]).filter((p) => preview.entries.some((e) => e.voucherPart === p));
  if (parts.length === 0) return <p className="text-sm text-slate-500">Không có bút toán.</p>;
  const dates = { invoice: day(preview.invoicePostingDate), goods: day(preview.goodsPostingDate), reversal: null };
  return (
    <div className="space-y-3">
      {parts.map((part) => (
        <div key={part}>
          <h3 className="text-xs font-semibold text-slate-500">
            {PART_LABEL[part]}
            {dates[part] && ` · ngày ${dates[part]}`}
          </h3>
          <ul className="divide-y divide-slate-100">
            {preview.entries
              .filter((e) => e.voucherPart === part)
              .map((e, i) => (
                <li key={i} className="flex flex-col gap-0.5 py-2 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-mono font-semibold text-primary">{`Nợ ${e.debitAccountCode} / Có ${e.creditAccountCode}`}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">{formatCurrency(e.amount)}</span>
                  </div>
                  <span className="text-xs text-slate-600 [overflow-wrap:anywhere]">
                    {[e.description, e.warehouseItemName, e.projectName && e.description?.includes(e.projectName) ? null : e.projectName].filter(Boolean).join(' · ')}
                  </span>
                  {!e.isTaxDeductible && (
                    <span>
                      <Tag tone="amber">Không được trừ thuế TNDN</Tag>
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function SettlementEntries({ preview }: { preview: (EntrySource & Pick<SettlementPreview, 'stockVariance' | 'consumedVariance'>) | undefined }) {
  const [open, setOpen] = useState(false);
  if (!preview) return null;
  return (
    <section className="rounded-block border border-slate-200/80 bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-slate-900"
      >
        {`Bút toán sẽ ghi (${preview.entries.length})`}
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-slate-100 p-4">
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-slate-500">Vào hàng còn trong kho</dt>
              <dd className="font-semibold tabular-nums">{formatCurrency(preview.stockVariance)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-slate-500">Phần hàng đã xuất dùng</dt>
              <dd className="font-semibold tabular-nums">{formatCurrency(preview.consumedVariance)}</dd>
            </div>
          </dl>
          <EntryList preview={preview} />
        </div>
      )}
    </section>
  );
}
