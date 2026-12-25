'use client';

import { X } from 'lucide-react';
import { IconAction, Tag } from '@/components-remake';
import { CurrencyInput } from '@/components';
import { FINANCE_BADGE_TONE_MAP, VOUCHER_STATUS_MAP } from '@/config/finance';
import { formatCurrency } from '@/utils/currency';
import type { VoucherStatus } from '@/types';
import { formatSigned } from './statement.utils';
import { pickedKey, type PickedVoucher } from './use-match-selection';

export function VoucherStatusTag({ status }: { status: VoucherStatus }) {
  const meta = VOUCHER_STATUS_MAP[status];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

interface MatchSelectedProps {
  picked: PickedVoucher[];
  readOnly: boolean;
  onRemove: (key: string) => void;
  onAmount: (key: string, amount: number) => void;
}

export function MatchSelected({ picked, readOnly, onRemove, onAmount }: MatchSelectedProps) {
  if (picked.length === 0) return <p className="text-sm text-slate-500">Chưa chọn chứng từ nào.</p>;
  return (
    <ul className="divide-y divide-slate-100 rounded-block border border-slate-200/80">
      {picked.map((v) => (
        <li key={pickedKey(v)} className="flex flex-wrap items-center gap-2 p-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-slate-900">{v.voucherNo}</span>
            <Tag tone={v.direction === 'in' ? 'green' : 'amber'}>{v.direction === 'in' ? 'Tiền vào' : 'Tiền ra'}</Tag>
            <VoucherStatusTag status={v.voucherStatus} />
          </div>
          {readOnly ? (
            <span className="font-mono text-sm font-semibold tabular-nums">
              {formatSigned(v.direction === 'in' ? v.amount : -v.amount)}
            </span>
          ) : (
            <>
              <CurrencyInput
                aria-label={`Số tiền ghép của chứng từ ${v.voucherNo}`}
                title={formatCurrency(v.amount)}
                inputMode="numeric"
                value={v.amount || ''}
                onChange={(value) => onAmount(pickedKey(v), value)}
                className="w-36 text-right tabular-nums"
              />
              <IconAction label={`Bỏ chọn ${v.voucherNo}`} onClick={() => onRemove(pickedKey(v))}>
                <X size={16} />
              </IconAction>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
