import { Tag } from '@/components-remake';
import { LINE_TYPE_MAP } from '@/config/finance-settlement';
import type { TaxInvoiceLineInput } from '@/types';
import { formatCurrency } from '@/utils/currency';

/** Dòng hàng nguyên văn vừa đọc từ XML, sẽ được lưu cùng hóa đơn */
export function InvoiceLinesPreview({ lines }: { lines: TaxInvoiceLineInput[] | null | undefined }) {
  if (!lines?.length) return null;
  return (
    <div className="rounded-block border border-slate-200/80 bg-white text-xs">
      <p className="border-b border-slate-100 px-3 py-2 font-medium text-slate-500">Dòng hàng trên hóa đơn ({lines.length})</p>
      <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
        {lines.map((line) => (
          <li key={line.lineNo} className="flex items-start justify-between gap-3 px-3 py-2">
            <div className="min-w-0">
              <p className="text-slate-900 [overflow-wrap:anywhere]">
                {line.lineNo}. {line.itemName}
              </p>
              <p className="text-slate-500 tabular-nums">
                {[
                  line.itemCode,
                  line.quantity !== null && `${line.quantity.toLocaleString('vi-VN')} ${line.unitText ?? ''}`,
                  line.unitPrice !== null && `đơn giá ${line.unitPrice.toLocaleString('vi-VN')}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="flex flex-none flex-col items-end gap-1">
              <span className="font-mono tabular-nums text-slate-900">{formatCurrency(line.amount)}</span>
              {line.lineType !== 'goods' && <Tag tone={LINE_TYPE_MAP[line.lineType].tone}>{LINE_TYPE_MAP[line.lineType].label}</Tag>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
