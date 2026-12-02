'use client';

import { memo, useMemo } from 'react';
import { Select, type SelectOption } from '@/components-remake';
import type { Account, VoucherImportRow } from '@/types';
import { cn } from '@/utils/cn';

export interface AccountOptionSet {
  options: SelectOption[];
  codes: ReadonlySet<string>;
}

/** Danh mục tài khoản hạch toán được thành lựa chọn "mã - tên"; dựng một lần cho cả bảng */
export function buildAccountOptions(accounts: Account[]): AccountOptionSet {
  const postable = accounts.filter((a) => a.isPostable);
  return {
    options: postable.map((a) => ({ value: a.accountCode, label: `${a.accountCode} - ${a.name}` })),
    codes: new Set(postable.map((a) => a.accountCode)),
  };
}

interface Props {
  label: string;
  rowKey: string;
  field: 'debitAccountCode' | 'creditAccountCode';
  value: string;
  accountSet: AccountOptionSet;
  invalid?: boolean;
  onUpdateRow: (rowKey: string, patch: Partial<VoucherImportRow>) => void;
}

/** Ô chọn tài khoản có tìm kiếm; mã lạ từ file vẫn hiện nguyên để sửa, kèm cảnh báo của server */
export const AccountSelectCell = memo(function AccountSelectCell({ label, rowKey, field, value, accountSet, invalid, onUpdateRow }: Props) {
  const options = useMemo(
    () =>
      value && !accountSet.codes.has(value)
        ? [{ value, label: `${value} (ngoài danh mục)` }, ...accountSet.options]
        : accountSet.options,
    [value, accountSet],
  );
  return (
    <div className={cn('w-44 rounded-control', invalid && 'ring-1 ring-red-400')}>
      <Select
        label={label}
        labelClassName="sr-only"
        value={value}
        options={options}
        searchable
        placeholder="Chọn TK"
        menuMinWidth={288}
        onChange={(v) => onUpdateRow(rowKey, { [field]: v })}
      />
    </div>
  );
});
