'use client';

import { useState } from 'react';
import { Input } from '@/components';
import type { StockCountLine } from '@/components/warehouse/stock-count';
import { money, num } from '@/components/warehouse/utils/format';
import { cn } from '@/utils/cn';
import { STOCK_COUNT_INPUT_SCROLL_MARGIN } from '../_constants/stock-count.constants';
import type { CellProps } from './stock-count-cells';

// Một dòng chú thích dưới ô giá: vì sao phải nhập, và giá áp cho phần nào
function priceHint({ item, draft, diff, priceRule }: StockCountLine): string | null {
  const onlyIncrease = item.openingBalanceAllowed && (diff ?? 0) > 0 && !priceRule?.coversOldStock;
  if (!priceRule?.required) return onlyIncrease ? 'Áp cho phần tăng thêm' : null;
  if (priceRule.coversOldStock) return `Chưa có giá vốn, không có giá thì nhập 0. Tính cả ${num(draft?.expected)} đang có, nếu chúng chưa có giá`;
  return onlyIncrease ? 'Chưa có giá vốn, áp cho phần tăng thêm. Không có giá thì nhập 0' : 'Chưa có giá vốn, không có giá thì nhập 0';
}

// Thiếu giá bắt buộc: viền vàng, chỉ chuyển đỏ sau khi rời ô mà vẫn trống. Sai định dạng: đỏ ngay.
function PriceInput({ line, disabled, onPatch }: CellProps) {
  const [left, setLeft] = useState(false);
  const { item, priceRule } = line;
  const missing = !!priceRule?.required && !line.priceText.trim();
  const formatError = missing ? null : line.priceError;
  const overdue = missing && left;
  const hint = formatError ? null : priceHint(line);

  return (
    <>
      <Input
        aria-label={`Đơn giá ${item.itemCode}`}
        aria-invalid={!!formatError || overdue || undefined}
        data-problem={line.priceError ? true : undefined}
        inputMode="numeric"
        autoComplete="off"
        fullWidth
        className={cn(
          'text-right tabular-nums lg:h-9 lg:px-2',
          STOCK_COUNT_INPUT_SCROLL_MARGIN,
          missing && 'border-amber-400 hover:border-amber-500',
          overdue && 'border-red-500 hover:border-red-500',
        )}
        disabled={disabled}
        value={line.priceText}
        placeholder={missing ? 'Nhập giá' : priceRule?.suggested != null ? `Giá vốn ${money(priceRule.suggested)}` : 'Theo giá vốn'}
        error={formatError ?? undefined}
        onBlur={() => setLeft(true)}
        onChange={(e) => onPatch(item, { price: e.target.value })}
      />
      {hint && (
        <span
          className={cn('mt-1 block text-xs', overdue ? 'text-red-600' : missing || priceRule?.coversOldStock ? 'text-amber-700' : 'text-slate-500')}
        >
          {hint}
        </span>
      )}
    </>
  );
}

export function PriceCell(props: CellProps) {
  const { item, priceRule, diff } = props.line;
  if (priceRule?.visible) return <PriceInput {...props} />;
  // Chênh lệch ghi theo giá vốn đang có: không nhập giá
  return diff && item.costPrice > 0 ? (
    <span className="text-xs tabular-nums text-slate-500">Giá vốn {money(item.costPrice)}</span>
  ) : (
    <span className="text-slate-400">–</span>
  );
}
