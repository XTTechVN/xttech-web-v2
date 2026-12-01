'use client';

import React from 'react';
import { Wallet } from 'lucide-react';
import { Textarea } from '@/components';
import { DateTimeField, Select } from '@/components-remake';
import type { VoucherType } from '@/types';
import {
  VOUCHER_FORM_TYPES,
  type VoucherMasterLookups,
} from './voucher-editor.constants';
import type { AccountantHeaderState } from './accountant-voucher-form';
import { VoucherPartnerFields } from './voucher-partner-fields';

const NO_PROJECT_LABEL = '-- Không gắn --';
const NO_DEPARTMENT_LABEL = '-- Không chọn --';

export interface AccountantVoucherHeaderProps {
  header: AccountantHeaderState;
  lookups: VoucherMasterLookups;
  disabled?: boolean;
  onChangeHeader: (patch: Partial<AccountantHeaderState>) => void;
}

export function AccountantVoucherHeader({
  header,
  lookups,
  disabled = false,
  onChangeHeader,
}: AccountantVoucherHeaderProps) {
  const isCashType = header.voucherType === 'cash_receipt' || header.voucherType === 'cash_payment';
  const isBankType = header.voucherType === 'bank_receipt' || header.voucherType === 'bank_payment';

  return (
    <div className="space-y-3 rounded-block border border-slate-200/80 bg-white p-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Select
          label="Loại chứng từ *"
          disabled={disabled}
          value={header.voucherType}
          options={VOUCHER_FORM_TYPES}
          onChange={(value) => onChangeHeader({ voucherType: value as VoucherType })}
        />
        <DateTimeField
          label="Ngày chứng từ *"
          disabled={disabled}
          value={header.voucherDate}
          onChange={(voucherDate) => onChangeHeader({ voucherDate })}
        />
        <DateTimeField
          label="Ngày hạch toán (Ghi sổ) *"
          disabled={disabled}
          value={header.postingDate}
          onChange={(postingDate) => onChangeHeader({ postingDate })}
        />
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
        {isCashType && (
          <div className="flex min-h-11 items-center gap-2 rounded-control border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary md:min-h-10">
            <Wallet size={15} className="shrink-0" />
            <span>Quỹ Tiền mặt duy nhất (TK {lookups.setting?.defaultCashAccountCode || '1111'})</span>
          </div>
        )}

        {isBankType && (
          <Select
            label="Tài khoản ngân hàng"
            menuMinWidth={360}
            disabled={disabled}
            placeholder="Chọn TK ngân hàng..."
            value={header.bankAccountId ? String(header.bankAccountId) : ''}
            options={lookups.bankAccounts
              .filter((b) => b.isActive)
              .map((b) => ({
                value: String(b.id),
                label: `${b.bankCode} - ${b.accountNumber} (${b.bankName})`,
              }))}
            onChange={(value) => onChangeHeader({ bankAccountId: value ? Number(value) : null })}
          />
        )}

        <Select
          label="Công trình / Dự án"
          searchable
          menuMinWidth={360}
          disabled={disabled}
          clearLabel={NO_PROJECT_LABEL}
          // Có giá trị mà không tìm thấy trong danh sách thì không được ghi là "không gắn"
          placeholder={header.projectId ? 'Chọn...' : NO_PROJECT_LABEL}
          value={header.projectId ? String(header.projectId) : ''}
          options={lookups.projects.map((p) => ({ value: String(p.id), label: `${p.code} - ${p.name}` }))}
          onChange={(value) => onChangeHeader({ projectId: value ? Number(value) : null })}
        />

        <Select
          label="Phòng ban"
          disabled={disabled}
          clearLabel={NO_DEPARTMENT_LABEL}
          placeholder={header.departmentId ? 'Chọn...' : NO_DEPARTMENT_LABEL}
          value={header.departmentId ? String(header.departmentId) : ''}
          options={lookups.departments.map((d) => ({ value: String(d.id), label: d.name }))}
          onChange={(value) => onChangeHeader({ departmentId: value ? Number(value) : null })}
        />
      </div>

      <VoucherPartnerFields
        partnerType={header.partnerType}
        customerId={header.customerId}
        supplierId={header.supplierId}
        employeeId={header.employeeId}
        contactName={header.contactName}
        contactAddress={header.contactAddress}
        showAddress
        lookups={lookups}
        disabled={disabled}
        onChange={(patch) => onChangeHeader(patch)}
      />

      <Textarea
        label="Diễn giải chung *"
        rows={2}
        fullWidth
        disabled={disabled}
        value={header.description}
        placeholder="Nhập diễn giải nghiệp vụ kinh tế phát sinh..."
        onChange={(e) => onChangeHeader({ description: e.target.value })}
      />
    </div>
  );
}
