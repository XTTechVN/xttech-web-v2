import { Alert } from '@/components';
import { money } from '../utils/format';
import type { ReceiptPrefill } from './receipt-rows';

/** Đối chiếu nhanh phiếu đang nhập với hóa đơn nguồn */
export function ReceiptPrefillNotice({ prefill, total }: { prefill: ReceiptPrefill; total: number }) {
  const difference = Math.round(total - prefill.invoiceGoodsAmount);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm tabular-nums text-slate-600">
        Tổng phiếu <strong className="text-slate-900">{money(total)}</strong> · Tiền hàng hóa đơn{' '}
        <strong className="text-slate-900">{money(prefill.invoiceGoodsAmount)}</strong> · Lệch{' '}
        <strong className={difference ? 'text-amber-700' : 'text-slate-900'}>{money(difference)}</strong>
        {difference !== 0 && ' (đơn giá làm tròn đến đồng, dòng không vào phiếu hoặc bạn đã sửa)'}
      </p>
      {prefill.notices.length > 0 && (
        <Alert variant="warning">
          <ul className="list-disc space-y-0.5 pl-4">
            {prefill.notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}
