'use client';

import { AlertTriangle, ArrowRight, Info, OctagonAlert } from 'lucide-react';
import { Tag } from '@/components-remake';
import { formatPricingGroup } from '@/config';
import { formatAccessoryUnit, type ReplacementAccessoryInfo, type ReplacementIssue, type ReplacementPreview } from '@/types';
import { formatCurrency } from '@/utils';
import { formatDelta, issueLabel } from './format';

function AccessoryCell({ title, a }: { title: string; a: ReplacementAccessoryInfo }) {
  return (
    <div className="min-w-0 flex-1 rounded-control bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{title}</p>
      <p className="mt-0.5 text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{a.name}</p>
      <p className="mt-1 flex flex-wrap items-center gap-1.5">
        {a.code && <Tag tone="blue">{a.code}</Tag>}
        <Tag>{formatAccessoryUnit(a.unit) || 'Chưa có ĐVT'}</Tag>
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Giá nhập <span className="font-mono tabular-nums text-slate-700">{formatCurrency(a.costPrice)}</span> · {formatPricingGroup(a.pricingGroup)}
      </p>
    </div>
  );
}

function IssueBox({ items, tone }: { items: ReplacementIssue[]; tone: 'blocker' | 'warning' | 'info' }) {
  if (items.length === 0) return null;
  const Icon = tone === 'blocker' ? OctagonAlert : tone === 'warning' ? AlertTriangle : Info;
  const box =
    tone === 'blocker'
      ? 'border-red-200 bg-red-50 text-red-800'
      : tone === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-slate-200 bg-slate-50 text-slate-700';
  return (
    <ul className={`flex flex-col gap-2 rounded-block border px-3 py-2.5 ${box}`} role={tone === 'blocker' ? 'alert' : undefined}>
      {items.map((it, i) => (
        <li key={`${it.code}-${i}`} className="flex gap-2 text-sm">
          <Icon size={16} className="mt-0.5 flex-none" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span className="font-medium">{issueLabel(it)}</span>
            {it.message && issueLabel(it) !== it.message && <span className="block text-xs opacity-90">{it.message}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-control bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

// Bước 2: so sánh cũ/mới, chặn và cảnh báo, tóm tắt (theo lựa chọn combo hiện tại)
export function ReplacePreview({ preview: p }: { preview: ReplacementPreview }) {
  const s = p.summary;
  // Lệch đơn vị đã có ô xác nhận riêng: bỏ dòng chặn trùng lặp
  const blockers = p.blockers.filter((b) => b.code !== 'UNIT_MISMATCH');
  const info = p.warnings.filter((w) => w.code === 'OVERRIDE_ORPHAN_NOT_COUNTED');
  const warnings = p.warnings.filter((w) => w.code !== 'OVERRIDE_ORPHAN_NOT_COUNTED');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
        <AccessoryCell title="Phụ kiện cũ" a={p.oldAccessory} />
        <ArrowRight size={18} className="hidden flex-none text-slate-400 md:block" aria-hidden />
        <AccessoryCell title="Phụ kiện mới" a={p.newAccessory} />
      </div>

      <IssueBox items={blockers} tone="blocker" />
      <IssueBox items={warnings} tone="warning" />

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="Combo sẽ đổi" value={String(s.comboCount)} />
        <Stat label="Dòng phụ kiện" value={String(s.lineCount)} />
        <Stat label="Bản sao sẽ tạo" value={String(s.ownCopyCount)} />
        <Stat label="Chênh giá vốn / bộ" value={formatDelta(s.costDeltaPerSet)} />
      </div>
      <p className="text-xs text-slate-500">
        Nhóm tính tiền: {formatPricingGroup(s.pricingGroupOld)} → {formatPricingGroup(s.pricingGroupNew)}. Giá combo tự tính theo giá nhập của các món nên đổi theo chênh lệch giá vốn.
      </p>
      <IssueBox items={info} tone="info" />
    </div>
  );
}
