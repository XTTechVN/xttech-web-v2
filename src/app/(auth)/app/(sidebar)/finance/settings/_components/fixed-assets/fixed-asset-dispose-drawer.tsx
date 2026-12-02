'use client';

import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, CurrencyInput, Input, Textarea } from '@/components';
import { FormDrawer, type FormDrawerBodyProps, useFormDirty } from '@/components/finance/shared';
import { Button, DateTimeField, DrawerBody, DrawerFooter, Select } from '@/components-remake';
import { disposeFixedAsset, previewFixedAssetDisposal } from '@/actions/finance';
import { useFinanceBankAccounts, useFixedAssetLookups } from '@/hooks/finance';
import type { FixedAsset, FixedAssetDisposalPreview, FixedAssetDisposePayload } from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { FixedAssetDisposePreview } from './fixed-asset-dispose-preview';

const MIN_REASON = 3;
/** TK nhận tiền thanh lý: tiền mặt, ngân hàng, phải thu khách hàng, phải thu khác */
const PROCEEDS_PREFIXES = ['111', '112', '131', '138'];

interface BodyProps extends FormDrawerBodyProps {
  asset: FixedAsset;
}

function DisposeForm({ asset, onClose, onCancel, onDirtyChange }: BodyProps) {
  const queryClient = useQueryClient();
  const { accounts, customers } = useFixedAssetLookups(true, true);
  const bankAccounts = useFinanceBankAccounts();
  const [date, setDate] = useState('');
  const [proceeds, setProceeds] = useState(0);
  const [accountId, setAccountId] = useState('');
  const [bankId, setBankId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [description, setDescription] = useState('');
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<{ key: string; data: FixedAssetDisposalPreview } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useFormDirty({ date, proceeds, accountId, bankId, customerId, description, reason }, onDirtyChange);

  const proceedsAccounts = accounts.filter(
    (a) => a.isPostable && PROCEEDS_PREFIXES.some((p) => a.accountCode.startsWith(p)),
  );
  const account = proceedsAccounts.find((a) => String(a.id) === accountId);
  const needBank = Boolean(account?.accountCode.startsWith('112'));
  const needCustomer = Boolean(account?.accountCode.startsWith('131'));

  const payload: FixedAssetDisposePayload = useMemo(
    () => ({
      disposalDate: date,
      proceedsAmount: proceeds,
      proceedsAccountId: proceeds > 0 && accountId ? Number(accountId) : null,
      proceedsBankAccountId: proceeds > 0 && needBank && bankId ? Number(bankId) : null,
      proceedsCustomerId: proceeds > 0 && needCustomer && customerId ? Number(customerId) : null,
      description: description.trim() || null,
      reason: reason.trim(),
    }),
    [date, proceeds, accountId, needBank, bankId, needCustomer, customerId, description, reason],
  );
  const payloadKey = JSON.stringify(payload);
  const isPreviewFresh = preview?.key === payloadKey;
  const canDispose = isPreviewFresh && preview.data.canExecute;

  const problem = (): string | null => {
    if (!date) return 'Vui lòng chọn ngày thanh lý.';
    if (reason.trim().length < MIN_REASON) return `Lý do thanh lý phải từ ${MIN_REASON} ký tự.`;
    if (proceeds > 0 && !accountId) return 'Vui lòng chọn tài khoản thu tiền thanh lý.';
    if (proceeds > 0 && needBank && !bankId) return 'Vui lòng chọn tài khoản ngân hàng nhận tiền.';
    if (proceeds > 0 && needCustomer && !customerId) return 'Vui lòng chọn khách hàng còn nợ tiền thanh lý.';
    return null;
  };

  const handlePreview = async () => {
    const error = problem();
    if (error) return showErrorToast(error);
    setPreviewing(true);
    try {
      setPreview({ key: payloadKey, data: await previewFixedAssetDisposal(asset.id, payload) });
    } catch (err) {
      showErrorToast(err, 'Không thể xem trước bút toán thanh lý');
    } finally {
      setPreviewing(false);
    }
  };

  const handleDispose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDispose) return;
    setSubmitting(true);
    try {
      await disposeFixedAsset(asset.id, payload);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(`Đã thanh lý tài sản ${asset.code}`);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Không thể thanh lý tài sản cố định');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleDispose} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DateTimeField label="Ngày thanh lý *" value={date} onChange={setDate} />
            <CurrencyInput
              label="Số tiền thu thanh lý, chưa VAT (VNĐ)"
              fullWidth
              value={proceeds || ''}
              className="text-right font-mono tabular-nums"
              onChange={setProceeds}
            />
          </div>

          {proceeds > 0 && (
            <div className="space-y-3 rounded-control border border-slate-200 bg-slate-50 p-3">
              <Select
                side
                searchable
                label="TK thu tiền *"
                value={accountId}
                placeholder="Chọn TK 111, 112, 131 hoặc 138"
                options={proceedsAccounts.map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` }))}
                onChange={setAccountId}
              />
              {needBank && (
                <Select
                  side
                  label="Ngân hàng nhận tiền *"
                  value={bankId}
                  placeholder="Chọn tài khoản ngân hàng"
                  options={bankAccounts.map((b) => ({ value: String(b.id), label: `${b.bankName} - ${b.accountNumber}` }))}
                  onChange={setBankId}
                />
              )}
              {needCustomer && (
                <Select
                  side
                  searchable
                  label="Khách hàng còn nợ *"
                  value={customerId}
                  placeholder="Chọn khách hàng"
                  options={customers.map((c) => ({ value: String(c.id), label: c.name }))}
                  onChange={setCustomerId}
                />
              )}
            </div>
          )}

          <Input
            label="Diễn giải chứng từ (tùy chọn)"
            fullWidth
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Textarea
            label={`Lý do thanh lý * (tối thiểu ${MIN_REASON} ký tự)`}
            fullWidth
            rows={2}
            value={reason}
            placeholder="VD: Bán máy cũ, hỏng không sửa được"
            onChange={(e) => setReason(e.target.value)}
          />

          <Alert variant="info">
            Hệ thống chỉ ghi nhận khoản thu chưa VAT. Hóa đơn GTGT đầu ra khi bán tài sản được lập ở màn Thuế và hóa đơn. Thanh lý ngày D thì tháng thanh lý chỉ khấu hao đến ngày D-1.
          </Alert>

          {preview && !isPreviewFresh && (
            <Alert variant="warning">Thông tin đã đổi sau lần xem trước. Bấm Xem trước bút toán để cập nhật.</Alert>
          )}
          {isPreviewFresh && <FixedAssetDisposePreview preview={preview.data} />}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
          <Button variant="outline" loading={previewing} onClick={handlePreview}>
            Xem trước bút toán
          </Button>
          <Button type="submit" loading={submitting} disabled={!canDispose} className="flex-1 md:flex-none">
            Thanh lý tài sản
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  asset: FixedAsset | null;
}

export function FixedAssetDisposeDrawer({ isOpen, onClose, asset }: Props) {
  return (
    <FormDrawer
      isOpen={isOpen && asset !== null}
      onClose={onClose}
      width={620}
      title={asset ? `Thanh lý tài sản ${asset.code}` : 'Thanh lý tài sản'}
    >
      {(form) => asset && <DisposeForm key={asset.id} asset={asset} {...form} />}
    </FormDrawer>
  );
}
