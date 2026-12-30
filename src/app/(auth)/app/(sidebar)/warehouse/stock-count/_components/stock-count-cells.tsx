import { Input } from '@/components';
import { LINE_NOTE_MAX_LENGTH, NO_LEDGER_HINT, type StockCountLine } from '@/components/warehouse/stock-count';
import { money, num } from '@/components/warehouse/utils/format';
import type { WarehouseItem } from '@/types';
import type { StockCountPatch } from '../_hooks/use-stock-count-sheet';

export interface CellProps {
  line: StockCountLine;
  disabled: boolean;
  onPatch: (item: WarehouseItem, value: StockCountPatch) => void;
}

// Tên, mã và thông báo "tồn đã đổi" của một dòng; data-stale để tô cả dòng
export function ItemCell({ line, disabled, onDiscard }: { line: StockCountLine; disabled: boolean; onDiscard: (ids: number[]) => void }) {
  const { item, draft, stale } = line;
  return (
    <div className="min-w-0" data-stale={stale || undefined}>
      <span className="block text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.itemName}</span>
      <span className="block font-mono text-xs text-slate-500">{item.itemCode}</span>
      {item.openingBalanceAllowed && <span className="block text-xs text-slate-500">{NO_LEDGER_HINT}</span>}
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

export function CountCell({ line, disabled, onPatch }: CellProps) {
  const { item, draft } = line;
  return (
    <>
      <Input
        aria-label={`Số thực tế ${item.itemCode}`}
        inputMode="decimal"
        autoComplete="off"
        fullWidth
        className="text-right tabular-nums"
        disabled={disabled}
        value={line.stale ? '' : (draft?.counted ?? '')}
        error={line.countError ?? undefined}
        onChange={(e) => onPatch(item, { counted: e.target.value })}
      />
      {line.countedStock != null && line.countedStock < item.reservedQty && (
        <span className="mt-1 block text-xs text-amber-700">Ít hơn số giữ chỗ</span>
      )}
    </>
  );
}

export function PriceCell({ line, disabled, onPatch }: CellProps) {
  const { item, priceRule, diff } = line;
  if (!priceRule?.visible) {
    // Chênh lệch ghi theo giá vốn đang có: không nhập giá
    return diff && item.costPrice > 0 ? (
      <span className="text-xs tabular-nums text-slate-500">Giá vốn {money(item.costPrice)}</span>
    ) : (
      <span className="text-slate-400">–</span>
    );
  }
  return (
    <>
      <Input
        aria-label={`Đơn giá ${item.itemCode}`}
        inputMode="numeric"
        autoComplete="off"
        fullWidth
        className="text-right tabular-nums"
        disabled={disabled}
        value={line.priceText}
        placeholder={priceRule.suggested != null ? `Giá vốn ${money(priceRule.suggested)}` : priceRule.required ? 'Bắt buộc' : 'Theo giá vốn'}
        error={line.priceError ?? undefined}
        onChange={(e) => onPatch(item, { price: e.target.value })}
      />
      {item.openingBalanceAllowed && (diff ?? 0) > 0 && !priceRule.coversOldStock && <span className="mt-1 block text-xs text-slate-500">Áp cho phần tăng thêm</span>}
      {priceRule.coversOldStock && <span className="mt-1 block text-xs text-amber-700">Áp cả cho tồn khai tay cũ chưa có giá, nếu có</span>}
    </>
  );
}

export function NoteCell({ line, disabled, onPatch }: CellProps) {
  const { item, draft } = line;
  return (
    <Input
      aria-label={`Ghi chú ${item.itemCode}`}
      autoComplete="off"
      fullWidth
      maxLength={LINE_NOTE_MAX_LENGTH}
      disabled={disabled}
      value={draft?.note ?? ''}
      onChange={(e) => onPatch(item, { note: e.target.value })}
    />
  );
}
