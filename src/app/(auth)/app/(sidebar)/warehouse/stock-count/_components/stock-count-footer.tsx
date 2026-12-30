import { Alert, Textarea } from '@/components';
import { Button } from '@/components-remake';
import { REASON_MAX_LENGTH } from '@/components/warehouse/stock-count';
import { num } from '@/components/warehouse/utils/format';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';

// Lý do chung, tóm tắt chênh lệch, lý do chưa gửi được và nút gửi
export function StockCountFooter({ sheet }: { sheet: StockCountSheetState }) {
  const { changed, blockers, missingIds, pending, errorMessage } = sheet;
  const increases = changed.filter((l) => l.diff > 0).length;
  const belowReserved = changed.filter((l) => l.countedStock < l.item.reservedQty).length;

  return (
    // Ghim đáy vùng cuộn: lúc nào cũng thấy lý do và nút lưu; lề âm để thanh sát mép trang
    <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-auto flex flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_8px_-6px_rgba(15,23,42,0.25)] md:-mx-6 md:-mb-6 md:px-6">
      {errorMessage && (
        <Alert variant="danger" className="max-h-28 overflow-y-auto whitespace-pre-line">
          {errorMessage}
        </Alert>
      )}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:gap-3">
        <div className="min-w-0 flex-1">
          <Textarea
            label="Lý do chung *"
            rows={1}
            fullWidth
            className="block py-2"
            maxLength={REASON_MAX_LENGTH}
            disabled={pending}
            value={sheet.reason}
            placeholder="Ví dụ: kiểm kê cuối tháng"
            onChange={(e) => sheet.setReason(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {missingIds.length > 0 && (
            <Button variant="outline" disabled={pending} onClick={() => sheet.discard(missingIds)}>
              Bỏ dòng không còn trong danh sách
            </Button>
          )}
          <Button className="flex-1 md:flex-none" loading={pending} disabled={blockers.length > 0} onClick={sheet.submit}>
            {sheet.submitLabel}
          </Button>
        </div>
      </div>
      <p className="max-h-16 overflow-y-auto text-xs text-slate-600">
        <strong className="font-semibold tabular-nums">{num(changed.length)}</strong> mặt hàng chênh lệch ({num(increases)} tăng,{' '}
        {num(changed.length - increases)} giảm)
        {belowReserved > 0 && <span className="text-amber-700">, {num(belowReserved)} mặt hàng đếm được ít hơn số giữ chỗ</span>}
        {blockers.map((b) => (
          <span key={b}> · {b}</span>
        ))}
      </p>
    </div>
  );
}
