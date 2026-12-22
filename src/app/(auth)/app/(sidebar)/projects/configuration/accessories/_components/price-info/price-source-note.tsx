import type { Accessory } from '@/types';

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN') : '');

// Ghi chú dưới ô giá nhập: giá chưa VAT; nhãn nguồn chỉ khi lần đổi cuối là phiếu nhập
export function PriceSourceNote({ accessory: a }: { accessory: Accessory }) {
  return (
    <div className="mt-1 text-xs text-slate-500">
      <p>Giá chưa VAT</p>
      {a.costPriceSource === 'receipt' && (
        <p className="text-primary">
          Cập nhật từ phiếu nhập {a.costPriceReceiptCode ?? ''} {a.costPriceUpdatedAt ? `lúc ${fmt(a.costPriceUpdatedAt)}` : ''}
        </p>
      )}
    </div>
  );
}
