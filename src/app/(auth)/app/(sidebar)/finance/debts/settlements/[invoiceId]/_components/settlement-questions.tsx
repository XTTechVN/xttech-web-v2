'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Checkbox, Radio, Textarea } from '@/components';
import { SHORTAGE_MODE_OPTIONS } from '@/config/finance-settlement';
import type { SettlementPreview } from '@/types';
import { formatCurrency } from '@/utils';
import { cn } from '@/utils/cn';
import type { LineView, SettlementForm } from './settlement-form';

interface Props {
  form: SettlementForm;
  views: LineView[];
  preview: SettlementPreview | undefined;
  vatDeductible: boolean;
  disabled: boolean;
  onChange: (patch: Partial<SettlementForm>) => void;
}

function shortageTitle(views: LineView[], amount: number) {
  const short = views.filter((v) => v.needsMatching && !v.matched);
  const [only] = short;
  if (short.length === 1 && only.missingQuantity) {
    return `Còn thiếu ${only.missingQuantity.toLocaleString('vi-VN')} ${only.line.unitText ?? ''} (${formatCurrency(amount)}). Xử lý thế nào?`;
  }
  return `Còn thiếu ${formatCurrency(amount)} tiền hàng${short.length > 1 ? ` ở ${short.length} dòng` : ''}. Xử lý thế nào?`;
}

const BOX = 'm-0 min-w-0 rounded-block border border-slate-200/80 bg-white p-4';
const LEGEND = 'float-left mb-3 w-full text-sm font-semibold text-slate-900';

/** Thu gọn khi để mặc định; đã tắt "được trừ" thì luôn mở để không bị bỏ sót */
function TaxOptions({ deductible, disabled, onChange }: { deductible: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);
  const open = expanded || !deductible;
  return (
    <div className="rounded-block border border-slate-200/80 bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setExpanded((v) => !v)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-slate-900"
      >
        Tùy chọn thuế
        <ChevronDown size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 py-3">
          <Checkbox label="Chi phí được trừ khi tính thuế TNDN" checked={deductible} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
          <p className="mt-1 text-xs text-slate-500">Bỏ chọn khi khoản này thiếu chứng từ hợp lệ nên không được tính vào chi phí khi quyết toán thuế.</p>
        </div>
      )}
    </div>
  );
}

export function SettlementQuestions({ form, views, preview, vatDeductible, disabled, onChange }: Props) {
  const unmatched = preview?.unmatchedAmount ?? 0;
  const isCompensation = unmatched > 0 && form.shortageMode === 'compensation';
  const noteRequired = Boolean(preview?.noteRequired) || isCompensation;
  const noteMissing = noteRequired && !form.note.trim();

  return (
    <div className="space-y-3">
      {unmatched > 0 && (
        <fieldset className={BOX} disabled={disabled}>
          <legend className={LEGEND}>{shortageTitle(views, unmatched)}</legend>
          <div className="clear-both flex flex-col gap-2">
            {SHORTAGE_MODE_OPTIONS.map((o) => (
              <Radio key={o.value} name="shortageMode" label={o.label} checked={form.shortageMode === o.value} onChange={() => onChange({ shortageMode: o.value })} />
            ))}
          </div>
        </fieldset>
      )}
      {!vatDeductible && (
        <fieldset className={BOX} disabled={disabled}>
          <legend className={LEGEND}>Vì sao thuế không được khấu trừ?</legend>
          <div className="clear-both flex flex-col gap-2">
            <Radio name="vatReason" label="Chưa chuyển khoản, trả tiền mặt" checked={!form.vatCostDeductible} onChange={() => onChange({ vatCostDeductible: false })} />
            <Radio name="vatReason" label="Lý do khác" checked={form.vatCostDeductible} onChange={() => onChange({ vatCostDeductible: true })} />
          </div>
        </fieldset>
      )}
      <TaxOptions deductible={form.costDeductible} disabled={disabled} onChange={(costDeductible) => onChange({ costDeductible })} />
      <Textarea
        label={`${isCompensation ? 'Tên người bồi thường và căn cứ' : 'Ghi chú'}${noteRequired ? ' *' : ''}`}
        rows={2}
        maxLength={1000}
        value={form.note}
        disabled={disabled}
        onChange={(e) => onChange({ note: e.target.value })}
        error={noteMissing ? 'Trường hợp này bắt buộc ghi chú.' : undefined}
        fullWidth
      />
    </div>
  );
}
