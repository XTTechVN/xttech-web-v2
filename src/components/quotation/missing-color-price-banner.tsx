import { AlertTriangle } from 'lucide-react';
import { missingColorPriceMessage } from '@/config';
import type { QuotationMissingColorPriceSummary } from '@/types';

export function MissingColorPriceBanner({ missingColorPriceDoorsCount: count, missingColorPriceDoors: doors }: QuotationMissingColorPriceSummary) {
  if (!count) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-control border-2 border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold">{missingColorPriceMessage(count)}</p>
        <p>Tiền nhôm của các bộ này đang tính 0đ. Hãy nhập đơn giá (đ/kg) cho màu ở Cấu hình, Hãng cung cấp rồi tính lại báo giá.</p>
        <ul className="max-h-24 space-y-0.5 overflow-y-auto">
          {doors.map((d) => (
            <li key={d.positionId} className="[overflow-wrap:anywhere]">
              <span className="font-semibold tabular-nums">{d.doorCode}</span> · {d.doorName}
              {d.brandName || d.colorName ? ` (${[d.brandName, d.colorName].filter(Boolean).join(' - ')})` : ''}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
