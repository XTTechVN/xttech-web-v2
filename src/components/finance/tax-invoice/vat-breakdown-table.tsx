import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import { VAT_RATE_MAP } from '@/config/finance';
import type { ParsedVatBreakdownItem } from '@/types';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';

/** Bảng kê thuế suất chỉ đọc từ XML hóa đơn */
export function VatBreakdownTable({ items }: { items: ParsedVatBreakdownItem[] }) {
  const { th, td, num } = LEDGER_CLASS;
  if (items.length === 0) return null;
  return (
    <LedgerTable caption="Đa thuế suất đọc từ XML hóa đơn" cols={['w-[28%]', 'w-[24%]', 'w-[24%]', 'w-[24%]']} tableClassName="min-w-[36rem]">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={th}>Nhóm thuế suất</th>
          <th scope="col" className={cn(th, 'text-right')}>Tiền chưa thuế</th>
          <th scope="col" className={cn(th, 'text-right')}>Thuế GTGT</th>
          <th scope="col" className={cn(th, 'text-right')}>Thành tiền</th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {items.map((b, idx) => (
          <tr key={idx} className={LEDGER_CLASS.row}>
            <td className={td}>{b.itemName || (b.vatRate ? VAT_RATE_MAP[b.vatRate]?.shortLabel : 'Chưa rõ thuế suất')}</td>
            <td className={cn(td, num)}>{formatCurrency(b.taxableAmount)}</td>
            <td className={cn(td, num)}>{formatCurrency(b.vatAmount)}</td>
            <td className={cn(td, num, 'font-semibold')}>{formatCurrency(b.totalAmount)}</td>
          </tr>
        ))}
      </tbody>
    </LedgerTable>
  );
}
