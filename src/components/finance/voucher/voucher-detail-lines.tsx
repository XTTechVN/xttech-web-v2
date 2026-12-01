import { Tag } from '@/components-remake';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { FINANCE_BADGE_TONE_MAP, getTaxDeductibleBadge } from '@/config/finance';
import { cn } from '@/utils/cn';
import { formatCurrency, readVietnameseNumber } from '@/utils/currency';
import type { VoucherDetail } from '@/types';

/** Bảng định khoản của chứng từ, kèm dòng tổng và số tiền bằng chữ */
export function VoucherDetailLines({ voucher }: { voucher: VoucherDetail }) {
  const { th, td, num } = LEDGER_CLASS;

  return (
    <LedgerTable caption={`Định khoản chứng từ ${voucher.voucherNo}`} tableClassName="min-w-3xl">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={cn(th, 'w-10 text-center')}>#</th>
          <th scope="col" className={th}>Diễn giải</th>
          <th scope="col" className={cn(th, 'w-24 text-center')}>TK Nợ</th>
          <th scope="col" className={cn(th, 'w-24 text-center')}>TK Có</th>
          <th scope="col" className={th}>Đối tượng / Công trình / KMCP</th>
          <th scope="col" className={cn(th, 'w-32 text-center')}>Thuế (B4)</th>
          <th scope="col" className={cn(th, 'w-36 text-right')}>Số tiền</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {voucher.lines.map((line, idx) => {
          const lineBadge = getTaxDeductibleBadge(line.isTaxDeductible);
          return (
            <tr key={line.id} className={LEDGER_CLASS.row}>
              <td className={cn(td, 'text-center text-slate-500')}>{idx + 1}</td>
              <td className={cn(td, 'font-medium text-slate-800')}>{line.description}</td>
              <td className={cn(td, 'text-center font-mono font-bold text-primary')}>
                {line.debitAccountCode || line.debitAccountId}
              </td>
              <td className={cn(td, 'text-center font-mono font-bold text-slate-700')}>
                {line.creditAccountCode || line.creditAccountId}
              </td>
              <td className={td}>
                {[
                  line.projectCode || line.projectName,
                  line.costItemName,
                  line.customerName || line.supplierName || line.employeeName,
                ]
                  .filter(Boolean)
                  .join(' • ') || '---'}
              </td>
              <td className={cn(td, 'text-center')}>
                <Tag tone={FINANCE_BADGE_TONE_MAP[lineBadge.variant]}>
                  {lineBadge.shortLabel || lineBadge.label}
                </Tag>
              </td>
              <td className={cn(td, num, 'font-semibold text-slate-900')}>{formatCurrency(line.amount)}</td>
            </tr>
          );
        })}
      </tbody>
      <tfoot className={LEDGER_CLASS.foot}>
        <tr>
          <td colSpan={6} className={cn(th, 'text-right')}>
            Tổng cộng ({voucher.amountInWords || readVietnameseNumber(Math.round(voucher.totalAmount))}):
          </td>
          <td className={cn(th, num, 'font-bold')}>{formatCurrency(voucher.totalAmount)}</td>
        </tr>
      </tfoot>
    </LedgerTable>
  );
}
