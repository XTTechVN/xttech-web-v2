'use client';

import { type ReactNode, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { formatNumber } from '@/components/supplier-price/format';
import type { PriceAxis } from '@/types';
import { cn } from '@/utils/cn';
import { type MatrixState, thresholdRange } from './matrix-state';

// Ô của bảng giá kiểu bảng tính: viền mảnh, tiêu đề nền màu chủ đạo nhạt (đặc để cột dính khi cuộn không lộ chữ bên dưới)
export const TABLE = 'w-auto border-separate border-spacing-0 text-sm [&_tbody_tr:last-child>*]:border-b-0 [&_tr>*:last-child]:border-r-0';
export const HEAD = 'border-b border-r border-slate-200 bg-[color-mix(in_srgb,var(--color-primary)_5%,white)] font-normal';
export const BODY = 'border-b border-r border-slate-200 bg-white p-0';
/** Khung bảng: co theo nội dung, cuộn ngang khi nhiều cột, bo góc ngoài */
export const FRAME = 'min-w-0 max-w-full overflow-x-auto rounded-lg border border-slate-200';
/** Chú thích nhỏ ở ô góc / tiêu đề cột */
export const CAPTION = 'text-xs font-semibold text-primary';

/** Dữ liệu và thao tác chung cho các dạng hiển thị bảng giá (2 trục / 1 trục / không trục) */
export interface MatrixViewProps {
  state: MatrixState;
  xAxis: PriceAxis | null;
  yAxis: PriceAxis | null;
  readOnly: boolean;
  allowNegative: boolean;
  /** Tiêu đề cột giá, vd "Giá / bộ (VNĐ)" */
  priceHeader: string;
  setX: (i: number, v: string) => void;
  setY: (j: number, v: string) => void;
  setCell: (i: number, j: number, v: string) => void;
  addX: () => void;
  addY: () => void;
  removeX: (i: number) => void;
  removeY: (j: number) => void;
}

const REMOVE_BTN =
  'flex size-6 flex-none cursor-pointer items-center justify-center rounded-full text-slate-400 transition-opacity hover:bg-red-50 hover:text-red-600 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100';

/** Số ngưỡng sửa tại chỗ: trông như chữ đậm màu chủ đạo; rê chuột gạch chân + nền nhạt, focus có viền ring nhỏ */
const INLINE_INPUT =
  'rounded-sm border-0 border-b border-dashed border-transparent bg-transparent px-0.5 text-center text-sm font-semibold tabular-nums outline-none hover:border-primary/50 hover:bg-primary/5 focus:border-transparent focus:bg-white focus:ring-2 focus:ring-primary/40 disabled:cursor-default disabled:hover:border-transparent disabled:hover:bg-transparent';

interface ThresholdProps {
  list: string[];
  index: number;
  /** Tên trục cho nhãn trợ năng, vd "Rộng cửa" */
  axisLabel: string;
  /** Vị trí cho nhãn trợ năng: cột / hàng của bảng 2 trục, khoảng của bảng 1 trục */
  slot: 'cột' | 'hàng' | 'khoảng';
  /** `column` = tiêu đề cột (căn giữa, × ở góc); `row` = tiêu đề hàng (căn trái, × cuối dòng) */
  layout: 'column' | 'row';
  readOnly: boolean;
  onChange: (value: string) => void;
  onRemove: () => void;
}

// Ô tiêu đề một ngưỡng, một dòng, sửa thẳng trên nhãn khoảng: "≤ [800]", "801 – [900]" (cận dưới suy ra, không sửa),
// ngưỡng "trở lên" hiện "> 900" (bấm để nhập giới hạn; để trống rồi rời ô thì trở lại "trở lên"). × xóa hiện khi rê / focus
export function ThresholdCell({ list, index, axisLabel, slot, layout, readOnly, onChange, onRemove }: ThresholdProps) {
  const [editingOpen, setEditingOpen] = useState(false);
  const value = list[index] ?? '';
  const range = thresholdRange(list, index);
  const tone = range.duplicate ? 'text-red-700' : 'text-primary';
  const label = `Ngưỡng ${axisLabel.toLowerCase()} ${slot} ${index + 1}, mm`;
  const title = range.duplicate ? 'Trùng ngưỡng' : undefined;

  const remove = !readOnly && list.length > 1 && (
    <button type="button" aria-label={`Xóa ngưỡng ${axisLabel.toLowerCase()} ${range.text}`} title="Xóa ngưỡng" className={REMOVE_BTN} onClick={onRemove}>
      <X size={13} />
    </button>
  );

  let line: ReactNode;
  if (range.open && !editingOpen) {
    const openText = <span className={cn('text-sm font-semibold tabular-nums', tone)}>{range.text}</span>;
    const hint = range.lower !== null && <span className="text-xs text-slate-400">trở lên</span>;
    line = readOnly ? (
      <span title={title ?? 'Trở lên'} className="inline-flex items-baseline gap-1">
        {openText}
        {hint}
      </span>
    ) : (
      <button
        type="button"
        aria-label={`${label}: trở lên. Bấm để nhập giới hạn`}
        title={title ?? 'Trở lên · bấm để nhập giới hạn'}
        className="inline-flex cursor-pointer items-baseline gap-1 rounded-sm border-b border-dashed border-transparent px-0.5 hover:border-primary/50 hover:bg-primary/5"
        onClick={() => setEditingOpen(true)}
      >
        {openText}
        {hint}
      </button>
    );
  } else {
    const prefix = range.lower === null ? '≤' : `${range.lower + 1} –`;
    line = (
      <span className={cn('inline-flex items-baseline gap-1 whitespace-nowrap text-sm tabular-nums', tone)} title={title}>
        <span className={range.lower === null ? 'font-semibold' : 'font-normal'}>{prefix}</span>
        <input
          aria-label={label}
          inputMode="numeric"
          autoFocus={range.open}
          className={cn(INLINE_INPUT, tone)}
          style={{ width: `${Math.max(value.length, 2) + 1}ch` }}
          value={value}
          disabled={readOnly}
          // Đang gõ thì giữ ô nhập kể cả khi xóa hết số (rỗng = "trở lên"); rời ô mà rỗng thì trở lại nhãn "trở lên"
          onFocus={() => setEditingOpen(true)}
          onBlur={() => setEditingOpen(false)}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
    );
  }

  if (layout === 'column') {
    return (
      <div className="group relative flex items-center justify-center px-7 py-2.5">
        {line}
        {remove && <span className="absolute right-0.5 top-0.5">{remove}</span>}
      </div>
    );
  }
  return (
    <div className="group flex items-center gap-2 py-2 pl-3 pr-1">
      <span className="min-w-0 flex-1">{line}</span>
      {remove || <span className="size-6 flex-none" aria-hidden />}
    </div>
  );
}

interface PriceProps {
  value: string;
  label: string;
  allowNegative: boolean;
  readOnly: boolean;
  onChange: (value: string) => void;
}

const isNumberText = (s: string) => /^-?\d+$/.test(s.trim());

// Ô giá kiểu bảng tính: không viền, lấp đầy ô; khi không gõ hiện số có dấu nghìn. Trống = "—" (báo giá riêng)
export function PriceCell({ value, label, allowNegative, readOnly, onChange }: PriceProps) {
  const [focused, setFocused] = useState(false);
  const shown = !focused && isNumberText(value) ? formatNumber(Number(value)) : value;
  const dashOnly = value.trim() === '-';
  return (
    <input
      aria-label={label}
      title={value.trim() === '' ? 'Báo giá riêng' : undefined}
      inputMode={allowNegative ? 'text' : 'numeric'}
      className={cn(
        'block h-10 w-full bg-transparent px-3 text-right font-mono text-sm tabular-nums text-slate-900 outline-none placeholder:text-slate-300 hover:bg-slate-50 focus:bg-white focus:ring-2 focus:ring-inset focus:ring-primary/50 disabled:hover:bg-transparent',
        dashOnly && 'bg-amber-50',
        value.trim().startsWith('-') && !dashOnly && 'text-red-700',
      )}
      value={shown}
      placeholder="—"
      disabled={readOnly}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// Nút tròn nhỏ "+" sát mép bảng (thêm cột ngưỡng), không chiếm ô trong bảng
export function AddRoundButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('flex size-8 flex-none cursor-pointer items-center justify-center rounded-full text-primary hover:bg-primary/10', className)}
    >
      <Plus size={16} />
    </button>
  );
}

// Nút chữ nhỏ "+ Thêm ..." dưới bảng (thêm hàng / khoảng)
export function AddTextButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-8 w-fit cursor-pointer items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary/10">
      <Plus size={14} aria-hidden /> {label}
    </button>
  );
}
