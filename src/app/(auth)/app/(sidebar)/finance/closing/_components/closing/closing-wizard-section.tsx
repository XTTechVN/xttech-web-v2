'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { BookCheck, Calculator, Eye, Loader2, Play, RotateCcw } from 'lucide-react';
import { Alert, Input } from '@/components';
import { Button, ConfirmDelete, DateTimeField, Select, TabState, Tag } from '@/components-remake';
import { executeClosing } from '@/actions';
import { ACCOUNTING_REGIME_MAP, CLOSING_STEP_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { ClosingCheckTarget, ClosingExecuteResponse } from '@/types';
import { cn, getErrorCode, showErrorToast, showSuccessToast } from '@/utils';
import { ClosingChecklist } from './closing-checklist';
import { ClosingCitForm } from './closing-cit-form';
import { ClosingCogsTable } from './closing-cogs-table';
import { ClosingPeriodsTable } from './closing-periods-table';
import { ClosingResultSummary } from './closing-result-summary';
import { ClosingStepsPanel } from './closing-steps-panel';
import { MONTH_LABELS } from './closing.constants';
import { cogsKey, getClosingErrorMessage, useClosingPreview, type CogsOverrides } from './use-closing-preview';

interface ClosingWizardSectionProps {
  onOpenVoucherDetail: (voucherId: number) => void;
  onClosingExecuted?: () => void;
  onNavigateTab?: (tab: ClosingCheckTarget, period: { year: number; month: number }) => void;
}

type ConfirmMode = 'run' | 'rerun';

const MONTH_OPTIONS = MONTH_LABELS.map((m) => ({ value: String(m.month), label: m.name }));

export function ClosingWizardSection({
  onOpenVoucherDetail,
  onClosingExecuted,
  onNavigateTab,
}: ClosingWizardSectionProps) {
  const { can } = useCan();
  const canRead = can('finance_statutory:read');
  const canPost = can('finance_voucher:post');
  const queryClient = useQueryClient();
  const now = dayjs();
  const [year, setYear] = useState<number>(now.year());
  const [month, setMonth] = useState<number>(now.month() + 1);
  const [postingDate, setPostingDate] = useState('');
  const [description, setDescription] = useState('');
  const [lastResult, setLastResult] = useState<ClosingExecuteResponse | null>(null);
  const [confirmMode, setConfirmMode] = useState<ConfirmMode | null>(null);
  const [executing, setExecuting] = useState(false);
  // null = chưa sửa giá vốn (dùng gợi ý); đổi kỳ thì về null
  const [cogsOverrides, setCogsOverrides] = useState<CogsOverrides | null>(null);
  // null = chưa sửa số thuế trích (dùng gợi ý); đổi kỳ thì về null
  const [citText, setCitText] = useState<string | null>(null);

  const previewState = useClosingPreview({
    year,
    month,
    postingDate,
    overrides: cogsOverrides,
    citText,
    enabled: canRead,
  });
  const { preview, postError } = previewState;
  const isStale = previewState.isFetching || previewState.hasInvalidInput;

  const changePeriod = (nextYear: number, nextMonth: number) => {
    setYear(nextYear);
    setMonth(nextMonth);
    setCogsOverrides(null);
    setCitText(null);
  };
  const changeCogsAmount = (projectId: number | null, amount: number) =>
    setCogsOverrides((prev) => ({ ...(prev ?? {}), [cogsKey(projectId)]: amount }));

  const periodLabel = `tháng ${month}/${year}`;
  const yearOptions = [now.year() - 1, now.year(), now.year() + 1].map((y) => ({
    value: String(y),
    label: `Năm ${y}`,
  }));
  const hasBlocker = Boolean(preview?.checks.some((c) => c.level === 'blocker'));
  const existing = preview?.existingPeriod ?? null;
  const canRun =
    canPost &&
    Boolean(preview) &&
    !hasBlocker &&
    !isStale &&
    postError === null;
  const regimeMeta = preview ? ACCOUNTING_REGIME_MAP[preview.regime] : undefined;
  const shownResult =
    lastResult && lastResult.period.year === year && lastResult.period.month === month ? lastResult : null;

  const handleExecute = async () => {
    if (!confirmMode) return;
    setExecuting(true);
    try {
      const res = await executeClosing({
        year,
        month,
        postingDate: postingDate || null,
        description: description.trim() || null,
        replaceExisting: confirmMode === 'rerun',
        cogsSelections: previewState.cogsSelections,
        citAmount: previewState.citAmount,
      });
      setLastResult(res);
      setConfirmMode(null);
      showSuccessToast(res.message || `Đã kết chuyển ${periodLabel} (${res.period.voucherCount} chứng từ)`);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      onClosingExecuted?.();
    } catch (err) {
      setConfirmMode(null);
      if (getErrorCode(err) === 'CLOSING_ALREADY_RUN') {
        showErrorToast(
          err,
          `Kỳ ${periodLabel} đã được kết chuyển (có thể vừa có người khác chạy). Màn hình đã tải lại; dùng nút "Chạy lại" nếu muốn lập lại.`,
        );
        previewState.refetch();
      } else {
        showErrorToast(getClosingErrorMessage(err, 'Không thể thực hiện kết chuyển cuối kỳ'));
      }
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-block border border-slate-200/80 bg-white p-4">
        <div className="flex flex-col justify-between gap-2 rounded-control border border-primary/20 bg-primary/5 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <BookCheck size={16} className="shrink-0 text-primary" />
            <span>
              Kết chuyển cuối kỳ theo đúng trình tự: chi phí sản xuất vào <strong>154</strong>, giá vốn công trình{' '}
              <strong>154 → 632</strong>, giảm trừ vào{' '}
              <strong>511</strong>, doanh thu và chi phí vào <strong>911</strong>, trích thuế TNDN{' '}
              <strong>3334</strong>, lãi/lỗ sau thuế sang <strong>4212</strong>. Mỗi bước là một chứng từ, ghi sổ ngay.
            </span>
          </div>
          {regimeMeta && (
            <Tag tone={FINANCE_BADGE_TONE_MAP[regimeMeta.variant]} className="shrink-0 self-start sm:self-auto">
              {`Chế độ ${regimeMeta.shortLabel || regimeMeta.label}`}
            </Tag>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Select label="Năm tài chính" value={String(year)} onChange={(v) => changePeriod(Number(v), month)} options={yearOptions} />
          <Select label="Tháng kết chuyển" value={String(month)} onChange={(v) => changePeriod(year, Number(v))} options={MONTH_OPTIONS} />
          <DateTimeField label="Ngày ghi sổ (mặc định cuối tháng)" value={postingDate} onChange={setPostingDate} />
          <Input label="Diễn giải" placeholder={`Kết chuyển cuối kỳ T${month}/${year}`} value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2">
          <Button
            variant="outline"
            disabled={!canRead}
            loading={previewState.isFetching}
            onClick={previewState.refetch}
            icon={<Calculator size={16} />}
          >
            Tính lại xem trước
          </Button>
          {canPost && !existing && (
            <Button disabled={!canRun} onClick={() => setConfirmMode('run')} icon={<Play size={16} />}>
              Thực hiện kết chuyển
            </Button>
          )}
        </div>
      </div>

      {!canRead && (
        <Alert variant="warning" title="Không có quyền xem trước kết chuyển">
          Xem trước kết chuyển cuối kỳ cần quyền xem báo cáo tài chính. Liên hệ quản trị viên nếu cần.
        </Alert>
      )}

      {existing && (
        <Alert variant="warning" title={`Kỳ ${periodLabel} đã kết chuyển`}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {`Đã có ${existing.voucherCount} chứng từ kết chuyển`}
              {existing.postedAt ? ` lúc ${dayjs(existing.postedAt).format('DD/MM/YYYY HH:mm')}` : ''}
              {existing.postedByName ? ` bởi ${existing.postedByName}` : ''}. Chạy lại sẽ hủy bộ chứng từ cũ và lập bộ mới.
            </span>
            {canPost && (
              <Button
                variant="outline"
                className="shrink-0"
                disabled={!canRun}
                onClick={() => setConfirmMode('rerun')}
                icon={<RotateCcw size={16} />}
              >
                Chạy lại
              </Button>
            )}
          </div>
        </Alert>
      )}

      {shownResult && shownResult.period.vouchers.length > 0 && (
        <Alert variant="success" title="Kết chuyển cuối kỳ thành công">
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span>{`Đã tạo ${shownResult.period.vouchers.length} chứng từ:`}</span>
            {shownResult.period.vouchers.map((v) => (
              <button
                key={v.voucherId}
                type="button"
                title={v.stepCode ? CLOSING_STEP_MAP[v.stepCode].label : undefined}
                onClick={() => onOpenVoucherDetail(v.voucherId)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-control border border-emerald-300 bg-white px-2 py-0.5 font-mono font-bold text-emerald-800 hover:bg-emerald-100 lg:min-h-0"
              >
                <Eye size={12} />
                {v.voucherNo}
              </button>
            ))}
          </div>
        </Alert>
      )}

      {canRead && (
        <TabState
          loading={previewState.isLoading}
          error={previewState.isError}
          onRetry={previewState.refetch}
          empty={false}
          emptyText=""
        >
          {preview && (
            <div className="space-y-4">
              <ClosingChecklist checks={preview.checks} onNavigateTab={(tab) => onNavigateTab?.(tab, { year, month })} />
              <ClosingCogsTable
                candidates={previewState.candidates}
                overrides={cogsOverrides}
                invalidKeys={previewState.invalidKeys}
                editable={canPost}
                onChangeAmount={changeCogsAmount}
                onResetSuggested={() => setCogsOverrides(null)}
              />
              <ClosingCitForm
                cit={preview.cit}
                regime={preview.regime}
                citText={citText}
                error={previewState.citError}
                editable={canPost}
                stale={isStale}
                inventoryWipNonDeductible={preview.nonDeductibleInventoryWipTotal}
                onChangeText={setCitText}
              />
              {postError !== null && (
                <Alert variant="danger" title="Không tính lại được xem trước">
                  {getClosingErrorMessage(postError, 'Không tính lại được xem trước theo số đã sửa')}
                </Alert>
              )}
              {isStale && (
                <p role="status" className="flex items-center gap-2 text-xs font-medium text-primary">
                  {previewState.isFetching && <Loader2 size={14} className="animate-spin" />}
                  {previewState.isFetching ? 'Đang tính lại…' : 'Sửa ô số liệu không hợp lệ để tính lại các bước.'}
                </p>
              )}
              <div className={cn('space-y-4 transition-opacity', isStale && 'pointer-events-none opacity-50')} aria-busy={isStale}>
                <ClosingStepsPanel steps={preview.steps} />
                <ClosingResultSummary
                  summary={preview.summary}
                  residualAccounts={preview.residualAccounts}
                  periodLabel={periodLabel}
                />
              </div>
            </div>
          )}
        </TabState>
      )}

      {canRead && (
        <ClosingPeriodsTable
          defaultYear={year}
          onOpenVoucherDetail={onOpenVoucherDetail}
          onClosingVoided={() => {
            setLastResult(null);
            onClosingExecuted?.();
          }}
        />
      )}

      <ConfirmDelete
        isOpen={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        tone={confirmMode === 'rerun' ? 'danger' : 'primary'}
        warning=""
        confirmLabel={confirmMode === 'rerun' ? 'Hủy bộ cũ và chạy lại' : 'Thực hiện kết chuyển'}
        title={confirmMode === 'rerun' ? `Chạy lại kết chuyển ${periodLabel}` : `Kết chuyển cuối kỳ ${periodLabel}`}
        pending={executing}
        onConfirm={handleExecute}
      >
        {confirmMode === 'rerun'
          ? `Toàn bộ chứng từ kết chuyển hiện có của ${periodLabel} sẽ bị hủy (xóa khỏi sổ cái) và hệ thống lập lại bộ mới theo số liệu hiện tại.`
          : `Hệ thống sẽ lập và ghi sổ ngay các chứng từ kết chuyển của ${periodLabel} theo từng bước đang hiển thị.`}
      </ConfirmDelete>
    </div>
  );
}
