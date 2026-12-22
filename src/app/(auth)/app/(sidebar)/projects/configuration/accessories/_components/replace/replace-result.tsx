'use client';

import { CheckCircle2 } from 'lucide-react';
import { Tag } from '@/components-remake';
import { REPLACEMENT_COMBO_STATUS_MAP, REPLACEMENT_COMBO_STATUS_TONE, REPLACEMENT_RESULT_NOTICE } from '@/config';
import type { ReplacementDetail } from '@/types';

// Kết quả sau khi áp dụng thay thế: số combo đã đổi / bỏ qua và nhắc về BOM, giá trọn gói
export function ReplaceResult({ result }: { result: ReplacementDetail }) {
  const applied = result.combos.filter((c) => c.status === 'applied').length;
  const skipped = result.combos.length - applied;
  return (
    <div className="flex flex-col gap-4 pt-4">
      <div className="flex items-start gap-3 rounded-block border border-green-200 bg-green-50 px-4 py-3">
        <CheckCircle2 size={20} className="mt-0.5 flex-none text-green-700" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-green-900 [overflow-wrap:anywhere]">
            Đã thay {result.oldName} bằng {result.newName}
          </p>
          <p className="mt-1 text-sm text-green-900">
            Đã đổi <strong>{applied}</strong> combo{skipped > 0 && <>, bỏ qua <strong>{skipped}</strong> combo</>}.
          </p>
        </div>
      </div>
      <p className="rounded-block border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{REPLACEMENT_RESULT_NOTICE}</p>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-block border border-slate-200/80 bg-white">
        {result.combos.map((c) => (
          <li key={c.comboId} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">{c.name}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5">
                <Tag tone="blue">{c.code}</Tag>
                {c.shadowCreated && <Tag tone="amber">Đã tạo bản sao riêng</Tag>}
              </p>
              {c.message && <p className="mt-1 text-xs text-amber-700 [overflow-wrap:anywhere]">{c.message}</p>}
            </div>
            <Tag tone={REPLACEMENT_COMBO_STATUS_TONE[c.status]}>{REPLACEMENT_COMBO_STATUS_MAP[c.status]}</Tag>
          </li>
        ))}
      </ul>
    </div>
  );
}
