'use client';

import { useMemo, useState } from 'react';
import { Alert, Textarea } from '@/components';
import { Button } from '@/components-remake';
import { getSettlementIssueText } from '@/config/finance-settlement';
import { useCan } from '@/hooks';
import { useAdjustmentPreview } from '@/hooks/finance';
import type { AdjustmentWorkspace } from '@/types';
import { formatCurrency } from '@/utils';
import { SettlementEntries } from '../settlement-entries';
import { useLeaveWarning } from '../use-leave-warning';
import { settlementErrorText } from '../use-settlement-actions';
import { AdjustmentFooter } from './adjustment-footer';
import { hasStaleLines, initialForm, toInput, type AdjustmentForm } from './adjustment-form';
import { AdjustmentLines } from './adjustment-lines';

/** Cảnh báo tờ khai đã hiện ở đầu trang */
const NOTICE_CODE = 'DECLARATION_REVIEW';

export function AdjustmentEditor({ workspace, dirtyRef }: { workspace: AdjustmentWorkspace; dirtyRef: React.RefObject<boolean> }) {
  const { can } = useCan();
  const { draft, invoice } = workspace;
  const [initial] = useState(() => initialForm(workspace));
  const [form, setForm] = useState<AdjustmentForm>(initial);
  const input = useMemo(() => toInput(invoice.id, form), [invoice.id, form]);
  const { preview, stale, error, refetch } = useAdjustmentPreview(input, input.lines.length > 0);

  const editable = draft ? Boolean(draft._can?.update) : can('finance_voucher:create');
  const dirty = form !== initial && JSON.stringify(form) !== JSON.stringify(initial);
  useLeaveWarning(dirty, dirtyRef);

  const taxable = invoice.totalAmount - invoice.vatAmount;
  const matched =
    input.lines.reduce((sum, l) => sum + l.amount, 0) === taxable &&
    input.lines.reduce((sum, l) => sum + l.vatAmount, 0) === invoice.vatAmount;
  let missing: string | null = null;
  if (input.lines.length === 0) missing = 'Nhập số chênh lệch cho ít nhất một mặt hàng.';
  else if (!matched) missing = 'Tổng các dòng chưa khớp hóa đơn.';
  else if (preview?.blockers.length) missing = 'Xử lý các mục "Chưa ghi sổ được" ở trên trước.';

  const warnings = (preview?.warnings ?? []).filter((w) => !(workspace.declarationNotice && w.code === NOTICE_CODE));

  return (
    <>
      <AdjustmentLines
        workspace={workspace}
        values={form.lines}
        editable={editable}
        onChange={(lineId, next) => setForm((prev) => ({ ...prev, lines: { ...prev.lines, [lineId]: next } }))}
      />
      <Textarea
        label="Ghi chú"
        rows={2}
        maxLength={1000}
        fullWidth
        disabled={!editable}
        value={form.note}
        onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
      />
      {error && (
        <Alert variant="danger" title={settlementErrorText(error, 'Không tính được số xem trước')}>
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
      {warnings.length > 0 && (
        <Alert variant="warning" title="Cần lưu ý">
          {warnings.map((w, i) => (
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
      <AdjustmentFooter
        draft={draft}
        input={input}
        preview={error ? undefined : preview}
        stale={stale}
        // Nháp bị bỏ dòng cũ phải lưu lại rồi mới ghi sổ được
        dirty={dirty || hasStaleLines(workspace)}
        editable={editable}
        makerChecker={workspace.makerCheckerEnabled}
        missing={missing}
      />
    </>
  );
}
