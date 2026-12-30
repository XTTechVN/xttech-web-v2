import { Alert, Textarea } from '@/components';
import { Button, Chip } from '@/components-remake';
import { REASON_MAX_LENGTH } from '@/components/warehouse/stock-count';
import { num } from '@/components/warehouse/utils/format';
import { STOCK_COUNT_REASON_SUGGESTIONS } from '../_constants/stock-count.constants';
import type { StockCountSheetState } from '../_hooks/use-stock-count-sheet';

interface Props {
  sheet: StockCountSheetState;
  /** Mở tab "Cần sửa" và đưa con trỏ tới ô lỗi đầu tiên */
  onShowProblems: () => void;
}

// Tóm tắt chênh lệch, lý do chưa gửi được, lý do chung và nút gửi
export function StockCountFooter({ sheet, onShowProblems }: Props) {
  const { changed, notices, problemCount, missingIds, pending, errorMessage, reason } = sheet;
  const increases = changed.filter((l) => l.diff > 0).length;
  const belowReserved = changed.filter((l) => l.countedStock < l.item.reservedQty).length;

  return (
    // Ghim đáy vùng cuộn: lúc nào cũng thấy lý do và nút lưu
    <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white shadow-[0_-4px_8px_-6px_rgba(15,23,42,0.25)]">
      <div className="flex w-full flex-col gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
        {errorMessage && (
          <Alert variant="danger" className="max-h-28 overflow-y-auto whitespace-pre-line">
            {errorMessage}
          </Alert>
        )}
        <div className="flex max-h-20 flex-wrap items-center gap-x-3 gap-y-1 overflow-y-auto text-xs text-slate-600">
          <p>
            <strong className="font-semibold tabular-nums text-slate-900">{num(changed.length)} dòng lệch</strong>: {num(increases)} tăng,{' '}
            {num(changed.length - increases)} giảm
            {belowReserved > 0 && <span className="text-amber-700">, {num(belowReserved)} dòng ít hơn giữ chỗ</span>}
          </p>
          {problemCount > 0 && (
            <button
              type="button"
              onClick={onShowProblems}
              className="min-h-11 cursor-pointer md:min-h-8 rounded-control border border-amber-300 bg-amber-50 px-2.5 font-medium tabular-nums text-amber-800 underline hover:bg-amber-100"
            >
              {num(problemCount)} dòng cần sửa
            </button>
          )}
          {notices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
          <div className="min-w-0 flex-1">
            <Textarea
              aria-label="Lý do chung *"
              rows={1}
              fullWidth
              className="block py-2"
              maxLength={REASON_MAX_LENGTH}
              disabled={pending}
              value={reason}
              placeholder="Lý do chung * (bắt buộc)"
              onChange={(e) => sheet.setReason(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {STOCK_COUNT_REASON_SUGGESTIONS.map((text) => (
              <Chip key={text} selected={reason === text} disabled={pending} onClick={() => sheet.setReason(text)}>
                {text}
              </Chip>
            ))}
            {missingIds.length > 0 && (
              <Button variant="outline" disabled={pending} onClick={() => sheet.discard(missingIds)}>
                Bỏ dòng không còn trong danh sách
              </Button>
            )}
            <Button className="flex-1 lg:flex-none" loading={pending} disabled={!sheet.canSubmit} onClick={sheet.submit}>
              {changed.length > 0 ? `${sheet.submitLabel} ${num(changed.length)} dòng` : sheet.submitLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
