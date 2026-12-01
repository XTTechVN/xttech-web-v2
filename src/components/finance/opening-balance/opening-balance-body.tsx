'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Alert, Input } from '@/components';
import { Button, DateTimeField, DrawerBody, DrawerFooter, Select } from '@/components-remake';
import { upsertOpeningBalances } from '@/actions/finance';
import { formatCurrency } from '@/utils/currency';
import { showErrorToast, showSuccessToast } from '@/utils/error';
import { includesSearchText } from '@/utils/string';
import type {
  Account,
  BankAccount,
  Customer,
  FinanceEmployeeLookup,
  OpeningBalanceEntry,
  OpeningBalanceInputItem,
  Project,
  VoucherDetail,
  WarehouseSupplier,
} from '@/types';
import {
  buildInitialOpeningRows,
  nextOpeningRowKey,
  serializeOpeningRows,
  type OpeningDraftRow,
} from './opening-balance.constants';
import { OpeningBalanceTable } from './opening-balance-table';

export interface OpeningBalanceBodyProps {
  initialEntries: OpeningBalanceEntry[];
  accounts: Account[];
  bankAccounts: BankAccount[];
  customers: Customer[];
  suppliers: WarehouseSupplier[];
  employees: FinanceEmployeeLookup[];
  projects: Project[];
  effectiveDate: string;
  onChangeDate: (date: string) => void;
  /** Đóng ngay (sau khi lưu xong) */
  onClose: () => void;
  /** Người dùng bấm Hủy: có hỏi lại khi còn thay đổi chưa lưu */
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onSuccess?: (voucher: VoucherDetail) => void;
}

export function OpeningBalanceBody({
  initialEntries,
  accounts,
  bankAccounts,
  customers,
  suppliers,
  employees,
  projects,
  effectiveDate,
  onChangeDate,
  onClose,
  onCancel,
  onDirtyChange,
  onSuccess,
}: OpeningBalanceBodyProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [addAccountId, setAddAccountId] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  const postableBsAccounts = useMemo(
    () =>
      accounts.filter(
        (a) =>
          a.isPostable &&
          a.isActive &&
          ['asset', 'liability', 'equity'].includes(a.category),
      ),
    [accounts],
  );

  const [rows, setRows] = useState<OpeningDraftRow[]>(() =>
    buildInitialOpeningRows(initialEntries, postableBsAccounts),
  );

  const [initialSnapshot] = useState(() => serializeOpeningRows(rows));
  const isDirty = useMemo(() => serializeOpeningRows(rows) !== initialSnapshot, [rows, initialSnapshot]);

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    return rows.filter(
      (r) =>
        includesSearchText(r.accountCode, search) ||
        includesSearchText(r.accountName, search),
    );
  }, [rows, search]);

  const { totalDebit, totalCredit, diff } = useMemo(() => {
    let d = 0;
    let c = 0;
    for (const r of rows) {
      d += r.debitBalance || 0;
      c += r.creditBalance || 0;
    }
    return { totalDebit: d, totalCredit: c, diff: d - c };
  }, [rows]);

  const handleAddAccountRow = () => {
    const acc = postableBsAccounts.find((a) => a.id === addAccountId);
    if (!acc) return;
    setRows((prev) => [
      ...prev,
      {
        rowKey: nextOpeningRowKey(),
        accountId: acc.id,
        accountCode: acc.accountCode,
        accountName: acc.name,
        debitBalance: 0,
        creditBalance: 0,
        bankAccountId: null,
        customerId: null,
        supplierId: null,
        employeeId: null,
        projectId: null,
        maturityTerm: null,
        note: '',
      },
    ]);
    setAddAccountId(0);
  };

  const handleSave = async () => {
    const nonZero: OpeningBalanceInputItem[] = rows
      .filter((r) => r.debitBalance > 0 || r.creditBalance > 0)
      .map((r) => ({
        accountId: r.accountId,
        debitBalance: Math.round(r.debitBalance),
        creditBalance: Math.round(r.creditBalance),
        bankAccountId: r.bankAccountId,
        customerId: r.customerId,
        supplierId: r.supplierId,
        employeeId: r.employeeId,
        projectId: r.projectId,
        maturityTerm: r.maturityTerm,
        note: r.note.trim() || null,
      }));
    if (nonZero.length === 0) {
      showErrorToast('Vui lòng nhập ít nhất một dòng số dư đầu kỳ khác 0.');
      return;
    }
    if (diff !== 0) {
      showErrorToast(
        `Tổng Nợ (${formatCurrency(totalDebit)}) phải bằng Tổng Có (${formatCurrency(totalCredit)}).`,
      );
      return;
    }
    setSubmitting(true);
    try {
      const saved = await upsertOpeningBalances({
        effectiveDate,
        description: `Số dư đầu kỳ Sổ Tài chính ngày ${effectiveDate}`,
        entries: nonZero,
      });
      await queryClient.invalidateQueries({ queryKey: ['finance'] });
      showSuccessToast('Đã lưu và ghi sổ Số dư đầu kỳ thành công!');
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      showErrorToast(err, 'Lỗi lưu số dư đầu kỳ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <DrawerBody>
        <div className="space-y-3 pt-4">
          <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-3">
            <DateTimeField label="Ngày hiệu lực đầu kỳ *" value={effectiveDate} onChange={onChangeDate} />
            <Input label="Tìm nhanh tài khoản" fullWidth value={search} placeholder="Mã TK hoặc tên..." onChange={(e) => setSearch(e.target.value)} />
            <div className="flex items-end gap-1.5">
              <div className="min-w-0 flex-1">
                <Select
                  label="Thêm dòng TK chi tiết"
                  searchable
                  placeholder="Chọn TK..."
                  value={addAccountId ? String(addAccountId) : ''}
                  options={postableBsAccounts.map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` }))}
                  onChange={(v) => setAddAccountId(Number(v))}
                />
              </div>
              <Button variant="outline" icon={<Plus size={16} />} disabled={!addAccountId} onClick={handleAddAccountRow}>
                Thêm
              </Button>
            </div>
          </div>

          {diff !== 0 && (
            <Alert variant="warning" title="Bảng cân đối đầu kỳ chưa cân">
              Chênh lệch Nợ - Có hiện tại: <strong className="font-mono">{formatCurrency(diff)}</strong>. Tổng Nợ phải bằng Tổng Có (kể cả TK 4111 Vốn góp) trước khi ghi sổ.
            </Alert>
          )}

          <OpeningBalanceTable
            rows={filteredRows}
            accounts={accounts}
            totalDebit={totalDebit}
            totalCredit={totalCredit}
            bankAccounts={bankAccounts}
            customers={customers}
            suppliers={suppliers}
            employees={employees}
            projects={projects}
            onUpdateRow={(key, patch) => setRows((prev) => prev.map((r) => (r.rowKey === key ? { ...r, ...patch } : r)))}
            onRemoveRow={(key) => setRows((prev) => prev.filter((r) => r.rowKey !== key))}
          />
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>Hủy</Button>
          <Button loading={submitting} onClick={handleSave} className="flex-1 md:flex-none">
            Lưu & Ghi sổ Đầu kỳ
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
