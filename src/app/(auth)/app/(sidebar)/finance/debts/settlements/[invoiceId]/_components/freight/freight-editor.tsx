'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert, Checkbox, Textarea } from '@/components';
import { Button, Chip } from '@/components-remake';
import { FREIGHT_METHOD_OPTIONS, getSettlementIssueText } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import { useFreightPreview } from '@/hooks/finance';
import type { FreightWorkspace, PurchaseFreightDetailLine } from '@/types';
import { formatCurrency } from '@/utils';
import { SettlementEntries } from '../settlement-entries';
import { useLeaveWarning } from '../use-leave-warning';
import { FreightFooter } from './freight-footer';
import { initialForm, manualTotal, toInput, type FreightForm } from './freight-form';
import { FreightLines } from './freight-lines';
import { FreightReceiptDrawer } from './freight-receipt-drawer';
import { freightErrorText } from './use-freight-actions';

const STEP = 'text-sm font-semibold text-slate-900';

export function FreightEditor({ workspace, dirtyRef }: { workspace: FreightWorkspace; dirtyRef: React.RefObject<boolean> }) {
  const { can } = useCan();
  const { draft, invoice } = workspace;
  const [initial] = useState(() => initialForm(draft));
  const [form, setForm] = useState<FreightForm>(initial);
  const [picking, setPicking] = useState(false);
  const input = useMemo(() => toInput(invoice.id, form), [invoice.id, form]);
  const { preview, stale, error, refetch } = useFreightPreview(input, input.lines.length > 0);

  const editable = draft ? Boolean(draft._can?.update) : can('finance_voucher:create');
  const dirty = form !== initial && JSON.stringify(form) !== JSON.stringify(initial);
  useLeaveWarning(dirty, dirtyRef);

  const manual = form.method === 'manual';
  const total = manualTotal(form);
  let missing: string | null = null;
  if (input.lines.length === 0) missing = 'Chọn ít nhất một phiếu nhập được chở.';
  else if (manual && total !== invoice.taxableAmount)
    missing = `Tổng các dòng đang là ${formatCurrency(total)}, phải đúng bằng ${formatCurrency(invoice.taxableAmount)}.`;
  else if (preview?.blockers.length) missing = 'Xử lý các mục "Chưa ghi sổ được" ở trên trước.';

  const patch = (next: Partial<FreightForm>) => setForm((prev) => ({ ...prev, ...next }));
  const mapLines = (map: (lines: PurchaseFreightDetailLine[]) => PurchaseFreightDetailLine[]) =>
    setForm((prev) => ({ ...prev, lines: map(prev.lines) }));

  return (
    <>
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={STEP}>1. Chọn phiếu nhập</h2>
          {editable && can('finance:read') && (
            <Button variant="outline" icon={<Plus size={16} />} onClick={() => setPicking(true)}>
              Chọn phiếu nhập
            </Button>
          )}
        </div>
        {form.lines.length === 0 && (
          <p className="rounded-block border border-slate-200/80 bg-white py-8 text-center text-sm text-slate-500">Chưa chọn phiếu nhập nào.</p>
        )}
      </section>
      <section className="space-y-2">
        <h2 className={STEP}>2. Chọn cách chia</h2>
        <div className="flex flex-wrap gap-2">
          {FREIGHT_METHOD_OPTIONS.map((o) => (
            <Chip key={o.value} selected={form.method === o.value} disabled={!editable} onClick={() => patch({ method: o.value })}>
              {o.label}
            </Chip>
          ))}
        </div>
        <p className="text-xs text-slate-600">
          Theo giá trị: hàng đắt chịu cước nhiều hơn. Theo khối lượng: hợp khi cước tính theo cân. Nhập tay: khi bạn đã biết cước từng món.
        </p>
        {form.lines.length > 0 && (
          <FreightLines
            lines={form.lines}
            shares={preview?.shares ?? []}
            manual={manual}
            editable={editable}
            onAmount={(id, amount) => mapLines((lines) => lines.map((l) => (l.receiptItemId === id ? { ...l, amount } : l)))}
            onRemove={(id) => mapLines((lines) => lines.filter((l) => l.receiptItemId !== id))}
          />
        )}
        {manual && form.lines.length > 0 && (
          <p aria-live="polite" className="text-sm font-semibold tabular-nums text-slate-900">
            Tổng các dòng {formatCurrency(total)} / tiền cước {formatCurrency(invoice.taxableAmount)}
          </p>
        )}
        <Checkbox
          label="Chi phí được trừ khi tính thuế TNDN"
          checked={form.costDeductible}
          disabled={!editable}
          onChange={(e) => patch({ costDeductible: e.target.checked })}
        />
        <Textarea
          label="Ghi chú"
          rows={2}
          maxLength={1000}
          fullWidth
          disabled={!editable}
          value={form.note}
          onChange={(e) => patch({ note: e.target.value })}
        />
      </section>
      <section className="space-y-3">
        <h2 className={STEP}>3. Xem trước và ghi sổ</h2>
        <Alert variant="info">
          <p>Nếu tiền cước này đã được ghi chi phí khi trả tiền cho tài xế, đừng ghi thêm ở đây.</p>
          <p>Nếu trả cước bằng tiền mặt, hỏi kế toán về thuế trước khi ghi sổ; ghi xong thì hóa đơn bị khóa sửa.</p>
        </Alert>
        {error && (
          <Alert variant="danger" title={freightErrorText(error, 'Không tính được số xem trước')}>
            <Button variant="outline" onClick={() => refetch()}>
              Tính lại
            </Button>
          </Alert>
        )}
        {preview && preview.blockers.length > 0 && (
          <Alert variant="danger" title="Chưa ghi sổ được">
            {preview.blockers.map((b, i) => (
              <p key={i}>{getSettlementIssueText(b.code, b.message)}</p>
            ))}
          </Alert>
        )}
        {preview && preview.warnings.length > 0 && (
          <Alert variant="warning" title="Cần lưu ý">
            {preview.warnings.map((w, i) => (
              <p key={i}>{getSettlementIssueText(w.code, w.message)}</p>
            ))}
          </Alert>
        )}
        {preview && preview.payableDelta !== 0 && (
          <p className="text-sm font-semibold text-slate-900" aria-live="polite">
            Công nợ nhà cung cấp {preview.payableDelta < 0 ? 'giảm' : 'tăng'} {formatCurrency(Math.abs(preview.payableDelta))}
          </p>
        )}
        <SettlementEntries
          preview={
            preview && {
              entries: preview.entries,
              invoicePostingDate: preview.vatPostingDate,
              goodsPostingDate: preview.postingDate,
              stockVariance: preview.stockVariance,
              consumedVariance: preview.consumedVariance,
            }
          }
        />
      </section>
      <FreightFooter
        draft={draft}
        input={input}
        preview={error ? undefined : preview}
        stale={stale}
        dirty={dirty}
        editable={editable}
        makerChecker={workspace.makerCheckerEnabled}
        missing={missing}
      />
      <FreightReceiptDrawer isOpen={picking} lines={form.lines} onClose={() => setPicking(false)} onApply={(lines) => patch({ lines })} />
    </>
  );
}
