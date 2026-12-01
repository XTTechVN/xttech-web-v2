import { BookCheck, Edit3, Printer, RotateCcw, XCircle } from 'lucide-react';
import { Button, IconAction } from '@/components-remake';
import type { VoucherSummary } from '@/types';
import { cn } from '@/utils/cn';

export interface VoucherRowHandlers {
  onPrint: (voucher: VoucherSummary) => void;
  onEditVoucher: (voucher: VoucherSummary) => void;
  onPostVoucher: (voucher: VoucherSummary) => void;
  onUnpostVoucher: (voucher: VoucherSummary) => void;
  onVoidVoucher: (voucher: VoucherSummary) => void;
}

interface VoucherRowActionsProps extends VoucherRowHandlers {
  voucher: VoucherSummary;
  /** Đang tải phiếu này để in / đang ghi sổ: khóa nút in */
  busy: boolean;
  /** Nhãn đầy đủ của nút in, theo mẫu in của từng loại chứng từ */
  printLabel: string;
  /** `icon`: ô thao tác trong bảng; `button`: nút có chữ dưới thẻ mobile */
  display: 'icon' | 'button';
}

/** Nút thao tác trên một dòng chứng từ (in, sửa, ghi sổ, bỏ ghi sổ, hủy) theo trạng thái và cờ `_can` */
export function VoucherRowActions({
  voucher,
  busy,
  printLabel,
  display,
  onPrint,
  onEditVoucher,
  onPostVoucher,
  onUnpostVoucher,
  onVoidVoucher,
}: VoucherRowActionsProps) {
  const isDraft = voucher.status === 'draft';
  const actions = [
    {
      show: true,
      label: printLabel,
      text: 'In',
      Icon: Printer,
      disabled: busy,
      className: undefined,
      run: onPrint,
    },
    {
      show: isDraft && Boolean(voucher._can?.update),
      label: 'Sửa',
      text: 'Sửa',
      Icon: Edit3,
      className: undefined,
      run: onEditVoucher,
    },
    {
      show: isDraft && Boolean(voucher._can?.post),
      label: 'Ghi sổ cái',
      text: 'Ghi sổ',
      Icon: BookCheck,
      className: 'text-emerald-700',
      run: onPostVoucher,
    },
    {
      show: voucher.status === 'posted' && Boolean(voucher._can?.unpost),
      label: 'Bỏ ghi sổ',
      text: 'Bỏ ghi sổ',
      Icon: RotateCcw,
      className: 'text-amber-700',
      run: onUnpostVoucher,
    },
    {
      show: voucher.status !== 'voided' && Boolean(voucher._can?.void),
      label: 'Hủy phiếu',
      text: 'Hủy',
      Icon: XCircle,
      className: 'text-red-600',
      run: onVoidVoucher,
    },
  ].filter((action) => action.show);

  return (
    <>
      {actions.map(({ label, text, Icon, disabled, className, run }) =>
        display === 'icon' ? (
          <IconAction
            key={label}
            label={label}
            disabled={disabled}
            className={cn('disabled:cursor-not-allowed disabled:opacity-40', className)}
            onClick={() => run(voucher)}
          >
            <Icon size={16} />
          </IconAction>
        ) : (
          <Button
            key={label}
            variant="outline"
            icon={<Icon size={16} />}
            disabled={disabled}
            className={className}
            onClick={() => run(voucher)}
          >
            {text}
          </Button>
        ),
      )}
    </>
  );
}
