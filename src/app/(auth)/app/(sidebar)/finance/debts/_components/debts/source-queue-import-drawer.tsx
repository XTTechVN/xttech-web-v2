'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightCircle } from 'lucide-react';
import { Alert, Checkbox, Textarea } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select, Tag } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, SOURCE_TYPE_MAP, VOUCHER_TYPE_OPTIONS } from '@/config/finance';
import type {
  Account,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
  SourceQueueImportPayload,
  SourceQueueItem,
  VoucherType,
} from '@/types';
import { formatCurrency, showErrorToast } from '@/utils';
import { AcceptanceImportForm } from './acceptance-import-form';
import {
  resolveBankGlAccountId,
  resolveCashAccountId,
  resolveTemplateSelectionPatch,
  toIdString,
} from './source-queue-import-helpers';

interface SourceQueueImportDrawerProps {
  item: SourceQueueItem | null;
  accounts: Account[];
  bankAccounts: BankAccount[];
  costItems: CostItem[];
  templates: AutoPostingTemplate[];
  canAutoPost?: boolean;
  enforceMakerChecker?: boolean;
  submitting: boolean;
  onClose: () => void;
  onConfirmImport: (payload: SourceQueueImportPayload) => Promise<void>;
}

interface SourceQueueImportFormProps extends Omit<SourceQueueImportDrawerProps, 'item'> {
  item: SourceQueueItem;
}

function SourceQueueImportForm({
  item,
  accounts,
  bankAccounts,
  costItems,
  templates,
  canAutoPost = false,
  enforceMakerChecker = true,
  submitting,
  onClose,
  onConfirmImport,
}: SourceQueueImportFormProps) {
  const [voucherType, setVoucherType] = useState<VoucherType>(item.suggestedVoucherType || 'general_journal');
  const [hasValidInvoice, setHasValidInvoice] = useState<boolean>(item.suggestedHasValidInvoice ?? false);
  const [templateId, setTemplateId] = useState(() => toIdString(item.suggestedTemplateId));
  const [bankAccountId, setBankAccountId] = useState(() => toIdString(item.suggestedBankAccountId));
  const [debitAccountId, setDebitAccountId] = useState(() => toIdString(item.suggestedDebitAccountId));
  const [creditAccountId, setCreditAccountId] = useState(() => toIdString(item.suggestedCreditAccountId));
  const [costItemId, setCostItemId] = useState(() => toIdString(item.suggestedCostItemId));
  const [voucherDate, setVoucherDate] = useState(item.sourceDate.slice(0, 10) || '');
  const [description, setDescription] = useState(item.description || item.title || '');
  const [autoPost, setAutoPost] = useState(false);

  const postableAccountOptions = useMemo(
    () => accounts.filter((a) => a.isPostable && a.isActive).map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` })),
    [accounts],
  );

  const templateOptions = useMemo(
    () => [
      { value: '', label: 'Không dùng mẫu (Theo định khoản bên dưới)' },
      ...templates.filter((t) => t.isActive).map((t) => ({ value: String(t.id), label: `${t.code} - ${t.name}` })),
    ],
    [templates],
  );

  const sourceMeta = SOURCE_TYPE_MAP[item.sourceType as keyof typeof SOURCE_TYPE_MAP];
  const isCashVoucher = voucherType === 'cash_receipt' || voucherType === 'cash_payment';
  const isBankVoucher = voucherType === 'bank_receipt' || voucherType === 'bank_payment';

  const handleTemplateChange = (nextTemplateId: string) => {
    const patch = resolveTemplateSelectionPatch({
      nextTemplateId,
      item,
      voucherType,
      bankAccountId,
      templates,
      bankAccounts,
      accounts,
    });
    setTemplateId(patch.templateId);
    setDebitAccountId(patch.debitAccountId);
    setCreditAccountId(patch.creditAccountId);
    setCostItemId(patch.costItemId);
    setHasValidInvoice(patch.hasValidInvoice);
  };

  const handleBankAccountChange = (nextBankId: string) => {
    setBankAccountId(nextBankId);
    const glId = resolveBankGlAccountId({ bankAccountId: nextBankId, bankAccounts, accounts });
    if (!glId) return;
    if (voucherType === 'bank_receipt') setDebitAccountId(glId);
    else if (voucherType === 'bank_payment') setCreditAccountId(glId);
  };

  const handleVoucherTypeChange = (nextType: VoucherType) => {
    setVoucherType(nextType);
    const cashId = resolveCashAccountId(accounts);
    const bankGlId = resolveBankGlAccountId({ bankAccountId, bankAccounts, accounts });
    if (nextType === 'cash_receipt' && cashId) setDebitAccountId(cashId);
    else if (nextType === 'bank_receipt' && bankGlId) setDebitAccountId(bankGlId);
    else if (nextType === 'cash_payment' && cashId) setCreditAccountId(cashId);
    else if (nextType === 'bank_payment' && bankGlId) setCreditAccountId(bankGlId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!debitAccountId || !creditAccountId) {
      showErrorToast('Vui lòng chọn đầy đủ TK Nợ và TK Có trước khi Import.');
      return;
    }
    await onConfirmImport({
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      voucherType,
      hasValidInvoice,
      autoPostingTemplateId: templateId ? Number(templateId) : null,
      bankAccountId: isBankVoucher && bankAccountId ? Number(bankAccountId) : null,
      debitAccountId: Number(debitAccountId),
      creditAccountId: Number(creditAccountId),
      costItemId: costItemId ? Number(costItemId) : null,
      voucherDate: voucherDate || undefined,
      postingDate: voucherDate || undefined,
      description: description.trim() || undefined,
      autoPost: canAutoPost ? autoPost : false,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-block border border-primary/20 bg-primary/5 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <Tag tone={FINANCE_BADGE_TONE_MAP[sourceMeta?.variant || 'default']}>{sourceMeta?.label || item.sourceType}</Tag>
              <span className="font-mono text-base font-bold tabular-nums text-primary">{formatCurrency(item.amount)}</span>
            </div>
            <div className="font-medium text-slate-700">{item.description}</div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Loại chứng từ sinh ra" value={voucherType} onChange={(v) => handleVoucherTypeChange(v as VoucherType)} options={VOUCHER_TYPE_OPTIONS} />
            <DateTimeField label="Ngày chứng từ / Ghi sổ" value={voucherDate} onChange={setVoucherDate} />
          </div>

          <Select label="Mẫu định khoản nhanh" value={templateId} onChange={handleTemplateChange} options={templateOptions} searchable />

          {isCashVoucher && (
            <div className="rounded-control border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
              Hạch toán vào Quỹ Tiền mặt hợp nhất (TK 1111 — Sổ quỹ S07-DN).
            </div>
          )}

          {isBankVoucher && (
            <Select
              label="Tài khoản ngân hàng áp dụng"
              value={bankAccountId}
              onChange={handleBankAccountChange}
              options={[{ value: '', label: 'Dùng TK ngân hàng mặc định' }, ...bankAccounts.filter((b) => b.isActive).map((b) => ({ value: String(b.id), label: `${b.bankCode} - ${b.accountNumber}` }))]}
            />
          )}

          {!creditAccountId && (
            <Alert variant="warning" title="Cần chọn TK Có">
              Hệ thống chưa xác định được TK Có cho phiếu này. Vui lòng chọn TK Có trước khi Import.
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="TK Nợ" value={debitAccountId} onChange={setDebitAccountId} options={[{ value: '', label: '-- Chọn tài khoản --' }, ...postableAccountOptions]} searchable />
            <Select label="TK Có" value={creditAccountId} onChange={setCreditAccountId} options={[{ value: '', label: '-- Chọn tài khoản --' }, ...postableAccountOptions]} searchable />
          </div>

          <Select
            label="Khoản mục chi phí"
            value={costItemId}
            onChange={setCostItemId}
            options={[{ value: '', label: 'Không gắn khoản mục chi phí' }, ...costItems.filter((c) => c.isActive).map((c) => ({ value: String(c.id), label: `${c.code} - ${c.name}` }))]}
            searchable
          />

          <Textarea label="Diễn giải chứng từ" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />

          <div className="space-y-2 rounded-block border border-slate-200 bg-slate-50 p-3">
            <Checkbox label="Có Hóa đơn GTGT hợp lệ (hasValidInvoice)" checked={hasValidInvoice} onChange={(e) => setHasValidInvoice(e.target.checked)} />
            <Checkbox label="Tự động ghi sổ cái (Post GL) ngay sau khi Import (Mặc định lưu Nháp)" checked={canAutoPost && autoPost} disabled={!canAutoPost} onChange={(e) => setAutoPost(e.target.checked)} />
            {!canAutoPost && (
              <p className="pl-6 text-[11px] text-amber-700">
                {enforceMakerChecker
                  ? 'Chế độ tách quyền Người lập ≠ Người ghi sổ đang bật: bắt buộc lưu Nháp để kế toán khác kiểm tra và Ghi sổ.'
                  : 'Bạn không có quyền Ghi sổ cái, chứng từ sẽ được lưu Nháp.'}
              </p>
            )}
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>Hủy</Button>
          <Button type="submit" loading={submitting} icon={<ArrowRightCircle size={16} />} className="flex-1 md:flex-none">Xác nhận Import</Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function SourceQueueImportDrawer({ item, onClose, submitting, ...rest }: SourceQueueImportDrawerProps) {
  // Đang gửi thì không cho đóng, giữ hành vi cũ của drawer
  const handleClose = () => {
    if (!submitting) onClose();
  };
  return (
    <Drawer isOpen={Boolean(item)} onClose={handleClose} label="Kiểm duyệt & Import Chứng từ" width={576}>
      <DrawerHeader
        title="Kiểm duyệt & Import Chứng từ"
        description={item ? `${item.sourceCode} • ${item.title}` : undefined}
        onClose={handleClose}
      />
      {item &&
        (item.sourceType === 'project_acceptance' ? (
          <AcceptanceImportForm
            key={`${item.sourceType}-${item.sourceId}`}
            item={item}
            accounts={rest.accounts}
            canAutoPost={rest.canAutoPost ?? false}
            submitting={submitting}
            onClose={handleClose}
            onConfirmImport={rest.onConfirmImport}
          />
        ) : (
          <SourceQueueImportForm key={`${item.sourceType}-${item.sourceId}`} item={item} submitting={submitting} onClose={handleClose} {...rest} />
        ))}
    </Drawer>
  );
}
