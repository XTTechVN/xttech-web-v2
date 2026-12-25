'use client';

import dayjs from 'dayjs';
import { Checkbox } from '@/components';
import { Tag } from '@/components-remake';
import { getSettlementIssueText } from '@/config/finance-settlement';
import type { SettlementCandidate } from '@/types';
import { formatCurrency } from '@/utils';

interface Props {
  rows: SettlementCandidate[];
  picked: number[];
  /** Dòng đang chọn phiếu nhập thì không chọn thêm đơn kính */
  locked: boolean;
  onToggle: (glassOrderId: number, on: boolean) => void;
}

/** Đơn đặt kính ghép nguyên đơn: không có số lượng, một đơn chọn được ở nhiều dòng hóa đơn */
export function GlassSources({ rows, picked, locked, onToggle }: Props) {
  return rows.map((c) => {
    const id = c.glassOrderId as number;
    const checked = picked.includes(id);
    return (
      <section key={id} className="rounded-block border border-slate-200/80 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Tag tone="blue">Đơn kính</Tag>
            <span className="font-mono text-sm font-bold text-slate-900">{c.sourceCode}</span>
          </span>
          <span className="text-xs text-slate-500">{[`Nhận ${dayjs(c.sourceDate).format('DD/MM/YYYY')}`, c.voucherNo].filter(Boolean).join(' · ')}</span>
        </div>
        <Checkbox label={c.itemName} checked={checked} disabled={!checked && (locked || Boolean(c.blockedCode))} onChange={(e) => onToggle(id, e.target.checked)} />
        <p className="pl-6 text-xs tabular-nums text-slate-500 [overflow-wrap:anywhere]">
          {[
            c.projectName,
            c.areaM2 ? `${c.areaM2.toLocaleString('vi-VN', { maximumFractionDigits: 3 })} m²` : null,
            c.remainingAmount > 0 ? `Tiền trên đơn ${formatCurrency(c.remainingAmount)}` : 'Chưa có giá',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {(c.supplierId === null || c.isAreaMatch) && (
          <div className="flex flex-wrap gap-1.5 pt-1 pl-6">
            {c.supplierId === null && <Tag tone="amber">Chưa ghi nhà cung cấp</Tag>}
            {c.isAreaMatch && <Tag tone="green">Khớp m²</Tag>}
          </div>
        )}
        {checked && c.supplierId === null && <p className="pt-1 pl-6 text-xs text-amber-700">Khi ghi sổ, đơn sẽ được gán nhà cung cấp của hóa đơn.</p>}
        {c.blockedCode && <p className="pl-6 text-xs text-amber-700">{getSettlementIssueText(c.blockedCode)}</p>}
      </section>
    );
  });
}
