'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { Button, ConfirmDelete, SearchField, Tag } from '@/components-remake';
import { deleteBankAccount } from '@/actions';
import { useCan } from '@/hooks';
import type { BankAccount } from '@/types';
import { includesSearchText, showErrorToast, showSuccessToast } from '@/utils';
import { BankAccountsTable } from './bank-accounts-table';

interface FundsBanksSectionProps {
  bankAccounts: BankAccount[];
  onRefreshMaster: () => Promise<void> | void;
  onCreateBankAccount: () => void;
  onEditBankAccount: (bank: BankAccount) => void;
}

export function FundsBanksSection({
  bankAccounts,
  onRefreshMaster,
  onCreateBankAccount,
  onEditBankAccount,
}: FundsBanksSectionProps) {
  const canManage = useCan().can('finance_setting:manage');
  const [search, setSearch] = useState('');
  const [deletingBank, setDeletingBank] = useState<BankAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredBanks = useMemo(
    () =>
      bankAccounts.filter(
        (b) =>
          !search.trim() ||
          includesSearchText(b.code, search) ||
          includesSearchText(b.accountNumber, search) ||
          includesSearchText(b.bankName, search) ||
          includesSearchText(b.accountHolder, search),
      ),
    [bankAccounts, search],
  );

  const handleConfirmDelete = async () => {
    if (!deletingBank) return;
    setDeleting(true);
    try {
      await deleteBankAccount(deletingBank.id);
      showSuccessToast(`Đã xóa tài khoản ngân hàng ${deletingBank.accountNumber}`);
      setDeletingBank(null);
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa tài khoản ngân hàng');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-block border border-primary/25 bg-white p-4 md:flex-row md:items-start md:p-5">
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-control bg-primary/5 p-2.5 text-primary">
            <Wallet size={20} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                1 Quỹ Tiền mặt chung (TK 1111 — Tiền Việt Nam)
              </h4>
              <Tag tone="teal">Sổ quỹ S07-DN duy nhất</Tag>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Hệ thống sử dụng 1 Quỹ Tiền mặt hợp nhất gắn với Tài khoản <span className="font-mono font-semibold text-primary">1111</span> theo chuẩn Thông tư 99/133 (không tách két đa quỹ VP/Xưởng). Mọi phiếu thu/chi tiền mặt đều hạch toán vào Sổ quỹ S07-DN; chi phí có hóa đơn GTGT và chi phí không hóa đơn được phân biệt qua trạng thái Hóa đơn hợp lệ &amp; Chỉ tiêu loại trừ TNDN (B4).
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <SearchField
          label="Tìm tài khoản ngân hàng"
          placeholder="Tìm mã, số tài khoản, tên ngân hàng, chủ TK..."
          value={search}
          onChange={setSearch}
        />
        {canManage && (
          <Button icon={<Plus size={16} />} onClick={onCreateBankAccount}>
            Thêm TK Ngân hàng
          </Button>
        )}
      </div>

      <BankAccountsTable
        bankAccounts={filteredBanks}
        onEditBankAccount={onEditBankAccount}
        onDeleteBankAccount={setDeletingBank}
      />

      <ConfirmDelete
        isOpen={Boolean(deletingBank)}
        onClose={() => setDeletingBank(null)}
        title="Xóa Tài khoản ngân hàng"
        pending={deleting}
        onConfirm={handleConfirmDelete}
      >
        Xác nhận xóa tài khoản <strong>{deletingBank?.accountNumber}</strong> ({deletingBank?.bankName})?
      </ConfirmDelete>
    </div>
  );
}
