'use client';

import { Tag } from '@/components-remake';
import { REPLACEMENT_COMBO_STATUS_MAP, REPLACEMENT_COMBO_STATUS_TONE } from '@/config';
import { formatAccessoryUnit, type ReplacementComboItem, type ReplacementResultCombo } from '@/types';
import { formatCurrency } from '@/utils';

interface SideProps {
  title: string;
  items: ReplacementComboItem[] | null;
  total: number;
  oldCode: string | null;
  newCode: string | null;
}

function Side({ title, items, total, oldCode, newCode }: SideProps) {
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>{title}</span>
        <span className="font-mono tabular-nums text-slate-600">{formatCurrency(total)}</span>
      </p>
      {items === null ? (
        <p className="text-xs text-slate-400">Không có dữ liệu chi tiết.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((it, i) => {
            const isOld = !!oldCode && it.accessoryCode === oldCode;
            const isNew = !!newCode && it.accessoryCode === newCode;
            return (
              <li
                key={`${it.accessoryId ?? 'x'}-${i}`}
                className={`rounded-control px-2 py-1 text-xs ${isNew ? 'bg-green-50 text-green-900' : isOld ? 'bg-red-50 text-red-800' : 'bg-slate-50 text-slate-700'}`}
              >
                <span className="[overflow-wrap:anywhere]">
                  {it.accessoryCode ? `${it.accessoryCode} · ` : ''}
                  {it.accessoryName || 'Phụ kiện đã xóa'}
                </span>
                <span className="ml-1.5 font-mono tabular-nums">
                  × {it.quantity}
                  {it.unit ? ` ${formatAccessoryUnit(it.unit)}` : ''}
                </span>
                {it.note && <span className="block text-[11px] opacity-80 [overflow-wrap:anywhere]">{it.note}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Một combo trong chi tiết lần thay thế: trạng thái và danh sách phụ kiện trước / sau
export function ReplaceDetailCombo({ combo: c, oldCode, newCode }: { combo: ReplacementResultCombo; oldCode: string | null; newCode: string | null }) {
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{c.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            <Tag tone="blue">{c.code}</Tag>
            {c.shadowCreated && <Tag tone="amber">Đã tạo bản sao riêng</Tag>}
          </p>
        </div>
        <Tag tone={REPLACEMENT_COMBO_STATUS_TONE[c.status]}>{REPLACEMENT_COMBO_STATUS_MAP[c.status]}</Tag>
      </div>
      {c.message && <p className="mt-1.5 text-xs text-amber-700 [overflow-wrap:anywhere]">{c.message}</p>}
      <div className="mt-2 flex flex-col gap-3 md:flex-row">
        <Side title="Trước" items={c.beforeItems} total={c.beforeTotal} oldCode={oldCode} newCode={newCode} />
        <Side title="Sau" items={c.afterItems} total={c.afterTotal} oldCode={oldCode} newCode={newCode} />
      </div>
    </li>
  );
}
