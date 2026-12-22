'use client';

import { ArrowRight } from 'lucide-react';
import { Tag } from '@/components-remake';
import { REPLACEMENT_COMBO_STATUS_MAP, REPLACEMENT_COMBO_STATUS_TONE } from '@/config';
import type { ReplacementPreviewCombo } from '@/types';
import { formatCurrency } from '@/utils';
import { applyForLabel, formatDelta, issueLabel } from './format';

const isSelectable = (c: ReplacementPreviewCombo) => c.status === 'ready' || c.status === 'conflict';

interface Props {
  combos: ReplacementPreviewCombo[];
  /** Combo bị bỏ chọn */
  excluded: ReadonlySet<number>;
  onToggle: (comboId: number) => void;
  onToggleAll: (selectAll: boolean) => void;
}

function ComboCard({ combo: c, checked, onToggle }: { combo: ReplacementPreviewCombo; checked: boolean; onToggle: () => void }) {
  const selectable = isSelectable(c);
  const dimmed = !selectable || !checked;
  return (
    <li className={`px-4 py-3 ${dimmed ? 'bg-slate-50/60' : ''}`}>
      <label className={`flex gap-3 ${selectable ? 'min-h-11 cursor-pointer' : ''}`}>
        <input
          type="checkbox"
          checked={selectable && checked}
          disabled={!selectable}
          onChange={onToggle}
          aria-label={`Chọn combo ${c.code}`}
          className="mt-1 size-5 flex-none cursor-pointer accent-primary disabled:cursor-not-allowed"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{c.name}</span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            <Tag tone="blue">{c.code}</Tag>
            {c.brandName && <Tag>{c.brandName}</Tag>}
            <Tag tone="violet">{applyForLabel(c.applyFor)}</Tag>
            {c.isSystem && <Tag tone="teal">Combo nền tảng</Tag>}
            {c.willCreateOwnCopy && <Tag tone="amber">Sẽ tạo bản sao riêng</Tag>}
            {c.losesDefaultFlag && <Tag tone="orange">Mất cờ mặc định</Tag>}
            {!c.isActive && <Tag>Tạm ngưng</Tag>}
            {c.status !== 'ready' && <Tag tone={REPLACEMENT_COMBO_STATUS_TONE[c.status]}>{REPLACEMENT_COMBO_STATUS_MAP[c.status]}</Tag>}
          </p>
          <ul className="mt-2 flex flex-col gap-1">
            {c.lines.map((line, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                <span className="min-w-0 [overflow-wrap:anywhere]">{line.note || 'Không ghi chú vị trí'}</span>
                <span className="flex items-center gap-1 font-mono tabular-nums text-slate-900">
                  {line.oldQuantity}
                  <ArrowRight size={12} className="text-slate-400" aria-label="thành" />
                  {line.newQuantity}
                </span>
                {line.duplicate && <Tag tone="amber">Trùng phụ kiện mới</Tag>}
              </li>
            ))}
          </ul>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-slate-500">
            <span>
              Giá trọn gói (giữ nguyên): <span className="font-mono tabular-nums text-slate-700">{formatCurrency(c.oldTotalComboPrice)}</span>
            </span>
            <span>
              Chênh giá vốn / bộ: <span className="font-mono tabular-nums text-slate-700">{formatDelta(c.costDelta)}</span>
            </span>
          </p>
          {c.warnings.length > 0 && (
            <ul className="mt-1.5 flex flex-col gap-0.5">
              {c.warnings.map((w, i) => (
                <li key={i} className="text-xs text-amber-700 [overflow-wrap:anywhere]">
                  {w.message || issueLabel(w)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </label>
    </li>
  );
}

// Danh sách combo chứa phụ kiện cũ, mỗi combo một thẻ có ô chọn; combo bị bỏ qua không chọn được
export function ReplaceComboList({ combos, excluded, onToggle, onToggleAll }: Props) {
  const selectable = combos.filter(isSelectable);
  const selectedCount = selectable.filter((c) => !excluded.has(c.comboId)).length;
  const allSelected = selectable.length > 0 && selectedCount === selectable.length;

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium text-slate-500">
          Combo chứa phụ kiện cũ
          <span className="ml-1.5 text-slate-400">
            (đã chọn {selectedCount}/{selectable.length})
          </span>
        </h3>
        {selectable.length > 1 && (
          <button
            type="button"
            onClick={() => onToggleAll(!allSelected)}
            className="min-h-11 cursor-pointer px-2 text-sm font-medium text-primary md:min-h-8"
          >
            {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        )}
      </div>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80 bg-white">
        {combos.map((c) => (
          <ComboCard key={c.comboId} combo={c} checked={!excluded.has(c.comboId)} onToggle={() => onToggle(c.comboId)} />
        ))}
      </ul>
    </section>
  );
}
