import { Check } from 'lucide-react';
import { Input } from '@/components';
import { LINE_NOTE_MAX_LENGTH, NO_LEDGER_HINT, StockCountDiff, type StockCountLine } from '@/components/warehouse/stock-count';
import { getItemColorLabel, getItemGroupName } from '@/components/warehouse/utils/catalog-info';
import { num } from '@/components/warehouse/utils/format';
import type { WarehouseItem } from '@/types';
import { cn } from '@/utils/cn';
import { STOCK_COUNT_INPUT_SCROLL_MARGIN } from '../_constants/stock-count.constants';
import type { StockCountPatch } from '../_hooks/use-stock-count-sheet';
import { focusSiblingCount } from '../_utils/stock-count-focus';

export interface CellProps {
  line: StockCountLine;
  disabled: boolean;
  onPatch: (item: WarehouseItem, value: StockCountPatch) => void;
}

// Vạch trái của dòng: vàng khi còn thiếu hoặc sai, xanh khi tăng, đỏ khi giảm
const toneOf = ({ stale, countError, priceError, diff }: StockCountLine) => {
  if (stale || countError || priceError) return 'warn';
  if (!diff) return undefined;
  return diff > 0 ? 'up' : 'down';
};

interface ItemCellProps {
  line: StockCountLine;
  disabled: boolean;
  onDiscard: (ids: number[]) => void;
}

// Tên, mã và thông báo "tồn đã đổi" của một dòng; data-stale để tô cả dòng, data-tone để kẻ vạch trái
export function ItemCell({ line, disabled, onDiscard }: ItemCellProps) {
  const { item, draft, stale } = line;
  return (
    <div className="min-w-0" data-stale={stale || undefined} data-tone={toneOf(line)}>
      <span className="block text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.itemName}</span>
      <span className="block text-xs text-slate-500 [overflow-wrap:anywhere]">
        <span className="font-mono">{item.itemCode}</span>
        {[getItemGroupName(item), item.brandName, getItemColorLabel(item)].filter(Boolean).map((text) => ` · ${text}`)}
        {item.openingBalanceAllowed && ` · ${NO_LEDGER_HINT}`}
      </span>
      {stale && draft && (
        <span className="mt-1 block text-xs text-amber-700">
          Tồn đổi từ {num(draft.expected)} thành {num(item.currentStock)}, số đã đếm ({draft.counted}) bị bỏ. Đếm lại hoặc{' '}
          <button type="button" disabled={disabled} className="cursor-pointer font-medium underline" onClick={() => onDiscard([item.id])}>
            bỏ dòng này
          </button>
          .
        </span>
      )}
    </div>
  );
}

export function CountCell({ line, disabled, onPatch, large }: CellProps & { large?: boolean }) {
  const { item, draft } = line;
  return (
    <>
      <Input
        aria-label={`Số thực tế ${item.itemCode}`}
        data-count-input
        data-problem={line.countError || line.stale ? true : undefined}
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        fullWidth
        className={cn('text-right tabular-nums lg:h-9', STOCK_COUNT_INPUT_SCROLL_MARGIN, large && 'h-12 text-lg font-semibold md:text-lg')}
        disabled={disabled}
        value={line.stale ? '' : (draft?.counted ?? '')}
        error={line.countError ?? undefined}
        onChange={(e) => onPatch(item, { counted: e.target.value })}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
          e.preventDefault();
          focusSiblingCount(e.currentTarget, e.key === 'ArrowUp' ? -1 : 1);
        }}
      />
      {line.countedStock != null && line.countedStock < item.reservedQty && (
        <span className="mt-1 block text-xs text-amber-700">Ít hơn số giữ chỗ</span>
      )}
    </>
  );
}

// Đếm khớp tồn khác với chưa đếm
export function DiffCell({ diff }: { diff: number | null }) {
  if (diff !== 0) return <StockCountDiff diff={diff} />;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
      <Check size={14} className="text-emerald-600" aria-hidden="true" />
      Khớp
    </span>
  );
}

export function NoteCell({ line, disabled, onPatch }: CellProps) {
  const { item, draft } = line;
  return (
    <Input
      aria-label={`Ghi chú ${item.itemCode}`}
      placeholder="Ghi chú"
      autoComplete="off"
      fullWidth
      className={cn('lg:h-9', STOCK_COUNT_INPUT_SCROLL_MARGIN)}
      maxLength={LINE_NOTE_MAX_LENGTH}
      disabled={disabled}
      value={draft?.note ?? ''}
      onChange={(e) => onPatch(item, { note: e.target.value })}
    />
  );
}
