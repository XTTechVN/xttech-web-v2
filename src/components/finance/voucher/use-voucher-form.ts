'use client';

import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  createVoucher,
  postVoucher,
  updateVoucher,
  uploadVoucherAttachments,
} from '@/actions/finance';
import { useCan } from '@/hooks';
import { getLocalDateString } from '@/hooks/use-local-today';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type {
  AutoPostingTemplate,
  TaxInvoice,
  VoucherAttachment,
  VoucherDetail,
  VoucherType,
} from '@/types';
import {
  buildLineFromAutoTemplate,
  buildVatDraftLineFromInvoice,
  buildVoucherSubmitPayload,
  computeDraftTotals,
  convertAccountantToWorkshopState,
  convertWorkshopToAccountantDraft,
  createEmptyDraftLine,
  createInitialAccountantHeader,
  createInitialWorkshopState,
  createPrefillLine,
  DEFAULT_NON_CASH_VAT_THRESHOLD,
  mapVoucherLinesToDraft,
  resolveTemplateDescription,
  useVoucherLookups,
  type AccountantHeaderState,
  type VoucherDraftLine,
  type VoucherEditorMode,
  type VoucherPrefill,
  type WorkshopFormState,
} from '@/components/finance/voucher-editor';
import { serializeVoucherDraft, type VoucherDraft } from './voucher-draft-snapshot';

export interface UseVoucherFormParams {
  initialData: VoucherDetail | null;
  defaultMode: VoucherEditorMode;
  defaultVoucherType: VoucherType;
  defaultBankAccountId: number | null;
  defaultHasValidInvoice: boolean;
  /** Điền sẵn cho chứng từ mới; bỏ qua khi đang sửa */
  prefill?: VoucherPrefill | null;
  /** Đóng ngay sau khi lưu thành công */
  onClose: () => void;
  onSuccess?: (voucher: VoucherDetail) => void;
}

/** Trạng thái, thao tác và lưu của form chứng từ (hai chế độ Xưởng / Kế toán dùng chung) */
export function useVoucherForm({
  initialData,
  defaultMode,
  defaultVoucherType,
  defaultBankAccountId,
  defaultHasValidInvoice,
  prefill = null,
  onClose,
  onSuccess,
}: UseVoucherFormParams) {
  const queryClient = useQueryClient();
  const { lookups, availableInvoices } = useVoucherLookups(true);
  const canPostByRole = useCan().can('finance_voucher:post');
  const today = getLocalDateString();

  const [mode, setMode] = useState<VoucherEditorMode>(defaultMode);
  const [savedVoucher, setSavedVoucher] = useState<VoucherDetail | null>(initialData);
  const [submitting, setSubmitting] = useState(false);

  const [workshopState, setWorkshopState] = useState<WorkshopFormState>(() =>
    createInitialWorkshopState({
      initialData,
      defaultVoucherType,
      defaultHasValidInvoice,
      today,
    }),
  );
  const [header, setHeader] = useState<AccountantHeaderState>(() =>
    createInitialAccountantHeader({
      initialData,
      prefill,
      defaultVoucherType,
      defaultBankAccountId,
      defaultHasValidInvoice,
      today,
    }),
  );
  const [lines, setLines] = useState<VoucherDraftLine[]>(() => {
    if (initialData?.lines?.length) return mapVoucherLinesToDraft(initialData.lines);
    return [!initialData && prefill ? createPrefillLine(prefill) : createEmptyDraftLine()];
  });
  const [linkedInvoices, setLinkedInvoices] = useState<TaxInvoice[]>(() => initialData?.taxInvoices || []);
  const [existingAttachments, setExistingAttachments] = useState<VoucherAttachment[]>(() => initialData?.attachments || []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const draft: VoucherDraft = { workshopState, header, lines, linkedInvoices, existingAttachments, pendingFiles };
  const snapshot = serializeVoucherDraft(draft);
  const [baseline, setBaseline] = useState(snapshot);
  const isDirty = snapshot !== baseline;

  const totals = useMemo(() => computeDraftTotals(lines), [lines]);
  const voucherStatus = savedVoucher?.status || 'draft';
  const isFormDisabled =
    submitting || voucherStatus === 'posted' || voucherStatus === 'voided';
  const enforceMakerChecker = lookups.setting?.enforceMakerChecker ?? true;
  const canPostDirectly = !enforceMakerChecker && canPostByRole;

  const handleModeSwitch = (nextMode: VoucherEditorMode) => {
    if (nextMode === mode) return;
    const next: VoucherDraft = { ...draft };
    if (nextMode === 'accountant') {
      const converted = convertWorkshopToAccountantDraft({ workshopState, header, lookups });
      if (converted.nextLines) {
        next.lines = converted.nextLines;
        setLines(converted.nextLines);
      }
      next.header = converted.nextHeader;
      setHeader(converted.nextHeader);
    } else {
      next.workshopState = convertAccountantToWorkshopState(workshopState, header, totals.grandTotal);
      setWorkshopState(next.workshopState);
    }
    setMode(nextMode);
    // Đổi chế độ khi chưa nhập gì thì không tính là thay đổi
    if (!isDirty) setBaseline(serializeVoucherDraft(next));
  };

  const handleWorkshopTemplate = (tpl: AutoPostingTemplate | null) => {
    setWorkshopState((prev) => ({
      ...prev,
      templateId: tpl?.id ?? null,
      voucherType:
        tpl?.voucherType === 'cash_receipt' || tpl?.voucherType === 'cash_payment'
          ? tpl.voucherType
          : prev.voucherType,
      hasValidInvoice: tpl ? tpl.defaultHasValidInvoice : prev.hasValidInvoice,
      description: resolveTemplateDescription(prev.description, prev.templateId, tpl, lookups.templates),
    }));
  };

  const handleAccountantTemplate = (tpl: AutoPostingTemplate) => {
    const nextDesc = resolveTemplateDescription(header.description, header.autoPostingTemplateId, tpl, lookups.templates);
    const nextHeader: AccountantHeaderState = { ...header, autoPostingTemplateId: tpl.id, hasValidInvoice: tpl.defaultHasValidInvoice, description: nextDesc };
    setHeader(nextHeader);
    setLines([
      buildLineFromAutoTemplate(
        tpl,
        nextHeader,
        lookups.accounts,
        lines[0]?.amount || 0,
        lookups.setting?.nonCashVatThreshold ?? DEFAULT_NON_CASH_VAT_THRESHOLD,
      ),
    ]);
  };

  const handleGenerateVatLine = (inv: TaxInvoice) => {
    if (inv.vatAmount <= 0) {
      showErrorToast('Hóa đơn không có tiền thuế GTGT.');
      return;
    }
    setLines((prev) => [...prev, buildVatDraftLineFromInvoice(inv, lookups.accounts, prev[0])]);
    showSuccessToast('Đã thêm dòng thuế GTGT vào tab Hạch toán!');
  };

  const handleSave = async (afterAction: 'draft' | 'post') => {
    const { payload, error } = buildVoucherSubmitPayload({
      mode,
      workshopState,
      header,
      lines,
      lookups,
      existingAttachments,
      linkedInvoices,
    });
    if (error || !payload) {
      showErrorToast(error || 'Dữ liệu chứng từ chưa hợp lệ');
      return;
    }
    setSubmitting(true);
    try {
      let saved = savedVoucher
        ? await updateVoucher(savedVoucher.id, payload)
        : await createVoucher(payload);
      setSavedVoucher(saved);
      // Phần đã lưu không còn là thay đổi; tệp chờ tải lên thì vẫn còn
      setBaseline(serializeVoucherDraft({ ...draft, pendingFiles: [] }));
      if (pendingFiles.length > 0) {
        saved = await uploadVoucherAttachments(saved.id, pendingFiles);
        setSavedVoucher(saved);
        setExistingAttachments(saved.attachments || []);
        setPendingFiles([]);
        setBaseline(serializeVoucherDraft({ ...draft, existingAttachments: saved.attachments || [], pendingFiles: [] }));
      }
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      if (afterAction === 'post') {
        saved = await postVoucher(saved.id);
        setSavedVoucher(saved);
        await queryClient.invalidateQueries({ queryKey: ['finance'] });
      }
      showSuccessToast(
        afterAction === 'post'
          ? `Đã lưu và ghi sổ chứng từ ${saved.voucherNo}!`
          : `Đã lưu nháp chứng từ ${saved.voucherNo}!`,
      );
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể lưu chứng từ');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    lookups,
    availableInvoices,
    mode,
    workshopState,
    header,
    lines,
    linkedInvoices,
    existingAttachments,
    pendingFiles,
    totals,
    isDirty,
    submitting,
    voucherStatus,
    isFormDisabled,
    enforceMakerChecker,
    canPostByRole,
    canPostDirectly,
    handleModeSwitch,
    handleWorkshopTemplate,
    handleAccountantTemplate,
    handleGenerateVatLine,
    handleSave,
    setLines,
    patchWorkshop: (patch: Partial<WorkshopFormState>) => setWorkshopState((prev) => ({ ...prev, ...patch })),
    patchHeader: (patch: Partial<AccountantHeaderState>) => setHeader((prev) => ({ ...prev, ...patch })),
    linkInvoice: (invoice: TaxInvoice) => setLinkedInvoices((prev) => [...prev, invoice]),
    unlinkInvoice: (id: number) => setLinkedInvoices((prev) => prev.filter((i) => i.id !== id)),
    addFiles: (files: File[]) => setPendingFiles((prev) => [...prev, ...files]),
    removePendingFile: (idx: number) => setPendingFiles((prev) => prev.filter((_, i) => i !== idx)),
    removeExistingAttachment: (idx: number) => setExistingAttachments((prev) => prev.filter((_, i) => i !== idx)),
  };
}
