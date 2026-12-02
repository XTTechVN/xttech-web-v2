'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CurrencyInput, Input, Switch } from '@/components';
import { Button, DrawerBody, DrawerFooter, Select } from '@/components-remake';
import {
  FormDrawer,
  type FormDrawerBodyProps,
  useFormDirty,
} from '@/components/finance/shared';
import { createBankAccount, getAccounts, updateBankAccount } from '@/actions/finance';
import { VIETNAM_BANKS } from '@/config/finance';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import type { BankAccount } from '@/types';

export interface BankAccountFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: BankAccount | null;
  onSuccess?: (bank: BankAccount) => void;
}

interface BankAccountFormBodyProps extends FormDrawerBodyProps {
  initialData?: BankAccount | null;
  onSuccess?: (bank: BankAccount) => void;
}

function BankAccountFormBody({
  initialData,
  onClose,
  onCancel,
  onDirtyChange,
  onSuccess,
}: BankAccountFormBodyProps) {
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const { data: accountsRes } = useQuery({
    queryKey: ['finance', 'accounts', 'all'],
    queryFn: () => getAccounts({ limit: 500 }),
    staleTime: 60_000,
  });

  const bankGlAccounts = useMemo(
    () =>
      (accountsRes?.items || []).filter(
        (a) => a.isPostable && a.isActive && a.accountCode.startsWith('112'),
      ),
    [accountsRes],
  );

  const [code, setCode] = useState(initialData?.code || '');
  const [accountNumber, setAccountNumber] = useState(initialData?.accountNumber || '');
  const [bankCode, setBankCode] = useState(initialData?.bankCode || 'VCB');
  const [bankName, setBankName] = useState(
    initialData?.bankName ||
      VIETNAM_BANKS.find((b) => b.code === 'VCB')?.shortName ||
      'Vietcombank',
  );
  const [branchName, setBranchName] = useState(initialData?.branchName || '');
  const [accountHolder, setAccountHolder] = useState(initialData?.accountHolder || '');
  const [glAccountId, setGlAccountId] = useState<number>(
    initialData?.glAccountId || bankGlAccounts[0]?.id || 0,
  );
  const [openingBalance, setOpeningBalance] = useState<number>(
    initialData?.openingBalance ?? 0,
  );
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);

  const effectiveGlId = glAccountId || bankGlAccounts[0]?.id || 0;

  useFormDirty(
    { code, accountNumber, bankCode, bankName, branchName, accountHolder, glAccountId, openingBalance, isActive },
    onDirtyChange,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !accountNumber.trim() || !bankName.trim() || !accountHolder.trim() || !effectiveGlId) {
      showErrorToast('Vui lòng nhập đầy đủ Mã, Số TK, Ngân hàng, Chủ TK và TK kế toán 112x.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        code: code.trim(),
        accountNumber: accountNumber.trim(),
        bankCode: bankCode.trim(),
        bankName: bankName.trim(),
        branchName: branchName.trim() || null,
        accountHolder: accountHolder.trim(),
        glAccountId: effectiveGlId,
        openingBalance,
        isActive,
      };
      const saved = initialData
        ? await updateBankAccount(initialData.id, payload)
        : await createBankAccount(payload);
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast(
        initialData ? 'Đã cập nhật tài khoản ngân hàng' : 'Đã thêm tài khoản ngân hàng',
      );
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Lỗi lưu tài khoản ngân hàng');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <DrawerBody>
        <div className="space-y-3.5 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Mã gợi nhớ *"
              fullWidth
              value={code}
              placeholder="VD: VCB_CTY"
              onChange={(e) => setCode(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                label="Số tài khoản ngân hàng *"
                fullWidth
                value={accountNumber}
                placeholder="0071001234567"
                onChange={(e) => setAccountNumber(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              side
              searchable
              label="Ngân hàng *"
              value={bankCode}
              options={VIETNAM_BANKS.map((b) => ({
                value: b.code,
                label: `${b.code} - ${b.shortName}`,
              }))}
              onChange={(nextCode) => {
                const meta = VIETNAM_BANKS.find((b) => b.code === nextCode);
                setBankCode(nextCode);
                if (meta) setBankName(meta.shortName);
              }}
            />
            <Input
              label="Tên ngân hàng *"
              fullWidth
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Chi nhánh"
              fullWidth
              value={branchName}
              placeholder="CN TP.HCM"
              onChange={(e) => setBranchName(e.target.value)}
            />
            <Input
              label="Chủ tài khoản *"
              fullWidth
              value={accountHolder}
              placeholder="CÔNG TY TNHH XTTECH"
              onChange={(e) => setAccountHolder(e.target.value)}
            />
          </div>

          <Select
            side
            label="TK Kế toán đối ứng (112*) *"
            value={effectiveGlId ? String(effectiveGlId) : ''}
            options={bankGlAccounts.map((a) => ({
              value: String(a.id),
              label: `${a.accountCode} - ${a.name}`,
            }))}
            onChange={(value) => setGlAccountId(Number(value))}
          />

          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
            <CurrencyInput
              label="Số dư đầu kỳ (VNĐ)"
              fullWidth
              value={openingBalance || ''}
              className="text-right font-mono tabular-nums"
              onChange={setOpeningBalance}
            />
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:mt-5">
              <Switch
                label="Đang hoạt động"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
            </div>
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" loading={submitting} className="flex-1 md:flex-none">
            {initialData ? 'Lưu thay đổi' : 'Thêm TK Ngân hàng'}
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

export function BankAccountFormDrawer({
  isOpen,
  onClose,
  initialData,
  onSuccess,
}: BankAccountFormDrawerProps) {
  return (
    <FormDrawer
      isOpen={isOpen}
      onClose={onClose}
      width={640}
      title={initialData ? `Sửa TK Ngân hàng ${initialData.accountNumber}` : 'Thêm Tài Khoản Ngân Hàng'}
    >
      {(form) => (
        <BankAccountFormBody
          key={initialData?.id ?? 'new'}
          initialData={initialData}
          onSuccess={onSuccess}
          {...form}
        />
      )}
    </FormDrawer>
  );
}
