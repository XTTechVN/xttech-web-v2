import { useMemo, useState } from 'react';
import { Select } from '@/components-remake';
import { VAT_RETURN_INDICATOR_OPTIONS } from '@/config/finance';
import type { Account } from '@/types';
import { INVOICE_STATUS_OPTIONS } from './tax.constants';

interface Props {
  accounts: Account[];
  vatAccountId: string;
  onVatAccountChange: (value: string) => void;
  indicator: string;
  onIndicatorChange: (value: string) => void;
  status: string;
  /** Không truyền thì ẩn ô trạng thái (hóa đơn mới) */
  onStatusChange?: (value: string) => void;
}

export function TaxInvoiceAccountFields({ accounts, vatAccountId, onVatAccountChange, indicator, onIndicatorChange, status, onStatusChange }: Props) {
  // "Điều chỉnh" chỉ đặt được qua loại hóa đơn; bản cũ đang ở trạng thái này thì vẫn hiện
  const [savedStatus] = useState(status);
  const statusOptions = INVOICE_STATUS_OPTIONS.filter((o) => o.value !== 'adjusted' || savedStatus === 'adjusted');
  const vatAccountOptions = useMemo(
    () => [
      { value: '', label: 'Tự động theo TK thuế mặc định (1331 / 33311)' },
      ...accounts
        .filter((a) => a.isPostable && (a.accountCode.startsWith('133') || a.accountCode.startsWith('333')))
        .map((a) => ({ value: String(a.id), label: `${a.accountCode} - ${a.name}` })),
    ],
    [accounts],
  );

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Select label="Tài khoản thuế GTGT" side value={vatAccountId} onChange={onVatAccountChange} options={vatAccountOptions} />
      <Select label="Chỉ tiêu tờ khai GTGT (TT89/2026)" side value={indicator} onChange={onIndicatorChange} options={VAT_RETURN_INDICATOR_OPTIONS} />
      {onStatusChange && (
        <Select label="Trạng thái hóa đơn" side value={status} onChange={onStatusChange} options={statusOptions} />
      )}
    </div>
  );
}
