'use client';

import { useMemo, useState } from 'react';
import { Alert } from '@/components';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
import { useSettlementPreview } from '@/hooks/finance';
import type { SettlementAllocationInput, SettlementWorkspace } from '@/types';
import { SettlementEntries } from './settlement-entries';
import { SettlementFooter } from './settlement-footer';
import { buildLineViews, initialForm, invalidGlassLines, sanitize, toInput, type SettlementForm } from './settlement-form';
import { SettlementGlassAmounts } from './settlement-glass-amounts';
import { SettlementLines } from './settlement-lines';
import { SettlementQuestions } from './settlement-questions';
import { SettlementSourceDrawer } from './settlement-source-drawer';
import { SettlementSummary } from './settlement-summary';
import { useLeaveWarning } from './use-leave-warning';
import { settlementErrorText } from './use-settlement-actions';

interface Props {
  workspace: SettlementWorkspace;
  onMap: () => void;
  /** Cho trang cha biết còn phần đang nhập chưa lưu */
  dirtyRef: React.RefObject<boolean>;
}

export function SettlementEditor({ workspace, onMap, dirtyRef }: Props) {
  const { can } = useCan();
  const { draft, invoice } = workspace;
  const [initial, setInitial] = useState(() => initialForm(workspace));
  const [form, setForm] = useState<SettlementForm>(initial);
  // Dữ liệu tải lại: chưa sửa gì thì nhận gợi ý mới, đang sửa thì giữ nguyên phần đã nhập
  const fresh = initialForm(workspace);
  if (form === initial && JSON.stringify(fresh) !== JSON.stringify(initial)) {
    setInitial(fresh);
    setForm(fresh);
  }
  const [sourceLineId, setSourceLineId] = useState<number | null>(null);
  const input = useMemo(() => toInput(invoice.id, form), [invoice.id, form]);
  const invalid = useMemo(() => invalidGlassLines(input.allocations, workspace.lines), [input, workspace.lines]);
  const previewInput = useMemo(() => sanitize(input, invalid), [input, invalid]);
  const { preview, stale, error, refetch } = useSettlementPreview(previewInput);

  const editable = draft ? Boolean(draft._can?.update) : can('finance_voucher:create');
  const dirty = form !== initial && JSON.stringify(form) !== JSON.stringify(initial);
  useLeaveWarning(dirty, dirtyRef);
  const views = buildLineViews(workspace.lines, form.allocations, workspace.candidates, preview);

  const unmatched = preview?.unmatchedAmount ?? 0;
  const noteRequired = Boolean(preview?.noteRequired) || (unmatched > 0 && form.shortageMode === 'compensation');
  let missing: string | null = null;
  if (invalid.size > 0) missing = 'Sửa tiền đơn kính đang để trống hoặc vượt số còn lại.';
  else if (preview?.blockers.length) missing = 'Xử lý các mục "Chưa ghi sổ được" ở trên trước.';
  else if (unmatched > 0 && !form.shortageMode) missing = 'Chọn cách xử lý phần còn thiếu.';
  else if (noteRequired && !form.note.trim()) missing = 'Nhập ghi chú rồi mới ghi sổ được.';

  const change = (patch: Partial<SettlementForm>) => setForm((prev) => ({ ...prev, ...patch }));
  const replaceLine = (lineId: number, next: SettlementAllocationInput[]) =>
    change({ allocations: [...form.allocations.filter((a) => a.taxInvoiceLineId !== lineId), ...next] });

  return (
    <>
      <SettlementSummary workspace={workspace} views={views} preview={preview} stale={stale} invalid={invalid.size > 0} />
      {error && (
        <Alert variant="danger" title={settlementErrorText(error, 'Không tính được số xem trước')}>
          <Button variant="outline" onClick={() => refetch()}>
            Tính lại
          </Button>
        </Alert>
      )}
      <SettlementLines
        views={views}
        editable={editable}
        onChangeSource={setSourceLineId}
        onMap={onMap}
        hasGlass={workspace.candidates.some((c) => c.glassOrderId !== null)}
      />
      <SettlementGlassAmounts views={views} allocations={form.allocations} preview={preview} editable={editable} onReplace={replaceLine} />
      <SettlementQuestions form={form} views={views} preview={preview} vatDeductible={invoice.isTaxDeductible} disabled={!editable} onChange={change} />
      <SettlementEntries preview={preview} />
      <SettlementFooter
        draft={draft}
        input={input}
        preview={error || invalid.size > 0 ? undefined : preview}
        stale={stale}
        dirty={dirty}
        editable={editable}
        makerChecker={workspace.makerCheckerEnabled}
        missing={missing}
        invalid={invalid.size > 0}
      />
      <SettlementSourceDrawer
        line={workspace.lines.find((l) => l.id === sourceLineId) ?? null}
        candidates={workspace.candidates}
        truncated={workspace.candidatesTruncated}
        allocations={form.allocations}
        onClose={() => setSourceLineId(null)}
        onApply={replaceLine}
      />
    </>
  );
}
