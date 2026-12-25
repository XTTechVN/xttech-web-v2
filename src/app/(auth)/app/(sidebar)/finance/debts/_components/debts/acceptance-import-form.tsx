'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightCircle } from 'lucide-react';
import { Checkbox, CurrencyInput, Textarea } from '@/components';
import { Button, DateTimeField, DrawerBody, DrawerFooter, Select } from '@/components-remake';
import { ACCEPTANCE_HARD_BLOCK_CODES } from '@/config/finance';
import type { Account, SourceQueueImportPayload, SourceQueueItem } from '@/types';
import { formatCurrency } from '@/utils';
import { AcceptanceContractSummary } from './acceptance-contract-summary';
import { toIdString } from './source-queue-import-helpers';

interface AcceptanceImportFormProps {
  item: SourceQueueItem;
  accounts: Account[];
  canAutoPost: boolean;
  submitting: boolean;
  onClose: () => void;
  onConfirmImport: (payload: SourceQueueImportPayload) => Promise<void>;
}

const isRevenueAccount = (code: string) => code.startsWith('5111') || code.startsWith('5112');

export function AcceptanceImportForm({
  item,
  accounts,
  canAutoPost,
  submitting,
  onClose,
  onConfirmImport,
}: AcceptanceImportFormProps) {
  const [revenue, setRevenue] = useState<number | ''>(item.suggestedRevenueAmount ?? '');
  const [vat, setVat] = useState<number | ''>(item.suggestedVatAmount ?? '');
  const [voucherDate, setVoucherDate] = useState(item.sourceDate.slice(0, 10));
  const [postingDate, setPostingDate] = useState(item.sourceDate.slice(0, 10));
  const [creditAccountId, setCreditAccountId] = useState(() => toIdString(item.suggestedCreditAccountId));
  const [description, setDescription] = useState(item.description || item.title || '');
  const [autoPost, setAutoPost] = useState(false);

  const revenueOptions = useMemo(
    () =>
      accounts
        .filter((a) => a.isPostable && a.isActive && isRevenueAccount(a.accountCode))
        .map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` })),
    [accounts],
  );
  const debitAccount = accounts.find((a) => a.id === item.suggestedDebitAccountId);

  const hardBlocked = item.blockedCode !== null && ACCEPTANCE_HARD_BLOCK_CODES.includes(item.blockedCode);
  const amountsReady = revenue !== '' && revenue > 0 && vat !== '';
  const canSubmit = !hardBlocked && amountsReady && Boolean(creditAccountId && voucherDate && postingDate);
  const reduced =
    (revenue !== '' && item.suggestedRevenueAmount !== null && revenue < item.suggestedRevenueAmount) ||
    (vat !== '' && item.suggestedVatAmount !== null && vat < item.suggestedVatAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // `canSubmit` đã bảo đảm hai ô tiền có số
    if (!canSubmit) return;
    await onConfirmImport({
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      voucherType: item.suggestedVoucherType,
      hasValidInvoice: item.suggestedHasValidInvoice,
      debitAccountId: item.suggestedDebitAccountId,
      creditAccountId: Number(creditAccountId),
      costItemId: item.suggestedCostItemId ?? null,
      voucherDate,
      postingDate,
      description: description.trim() || undefined,
      autoPost: canAutoPost ? autoPost : false,
      revenueAmount: revenue,
      vatAmount: vat,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4">
          <AcceptanceContractSummary item={item} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CurrencyInput
              label="Doanh thu chưa thuế *"
              inputMode="numeric"
              fullWidth
              disabled={hardBlocked}
              value={revenue}
              onChange={setRevenue}
            />
            <CurrencyInput
              label="Thuế GTGT * (không có thì nhập 0)"
              inputMode="numeric"
              fullWidth
              disabled={hardBlocked}
              value={vat}
              onChange={setVat}
            />
          </div>
          <div className="space-y-1 text-xs text-slate-500">
            {amountsReady && <p className="font-semibold text-slate-700">{`Tổng phải thu: ${formatCurrency(revenue + vat)}`}</p>}
            {item.suggestedRevenueAmount !== null && (
              <p>Số gợi ý tính từ giá hợp đồng (đã gồm thuế GTGT), tách ra tiền hàng và thuế. Nếu đã xuất hóa đơn, nhập đúng số trên hóa đơn.</p>
            )}
            <p>Nhập hóa đơn đầu ra cùng tháng, nếu không tờ khai GTGT sẽ không duyệt được.</p>
            {reduced && <p className="font-semibold text-amber-700">Phần còn lại của biên bản này sẽ không được gợi ý nữa.</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DateTimeField label="Ngày chứng từ" value={voucherDate} onChange={setVoucherDate} />
            <DateTimeField label="Ngày ghi sổ" value={postingDate} onChange={setPostingDate} />
          </div>

          <Select label="TK doanh thu (Có)" value={creditAccountId} onChange={setCreditAccountId} options={revenueOptions} />
          <p className="text-xs text-slate-500">
            {`TK Nợ: ${debitAccount ? `${debitAccount.accountCode} - ${debitAccount.name}` : '131 - Phải thu khách hàng'}`}
          </p>

          <Textarea label="Diễn giải chứng từ" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} fullWidth />

          <Checkbox
            label="Ghi sổ cái ngay sau khi nhập (mặc định lưu Nháp)"
            checked={canAutoPost && autoPost}
            disabled={!canAutoPost}
            onChange={(e) => setAutoPost(e.target.checked)}
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} disabled={!canSubmit} icon={<ArrowRightCircle size={16} />} className="flex-1 md:flex-none">
            Ghi chứng từ
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}
