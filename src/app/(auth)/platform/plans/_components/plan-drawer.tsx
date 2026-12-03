'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Input, Switch, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, Tag } from '@/components-remake';
import { moduleShortName } from '@/utils';
import type { PricingModule, PricingPlan, PricingPlanInput } from '@/types';
import { CYCLES, LIMIT_UNITS, capOf, hasTax, limitLabel, priceOf, priceText, taxOf, type Cycle } from './plan-data';

type Plan = PricingPlan;

interface Props {
  plan: Plan | null;
  modules: PricingModule[];
  saving?: boolean;
  onClose: () => void;
  onSave: (id: number, data: PricingPlanInput) => Promise<boolean>;
}

function PlanForm({
  draft,
  modules,
  saving,
  onSave,
  onCancel,
}: {
  draft: Plan;
  modules: PricingModule[];
  saving?: boolean;
  onSave: (p: Plan) => void;
  onCancel: () => void;
}) {
  const isNew = draft.id === 0;
  const [p, setP] = useState<Plan>(draft);
  const [error, setError] = useState('');
  const setLimit = (key: string, v: string) =>
    setP((s) => {
      const old = s.limits.find((l) => l.limitKey === key);
      const rest = s.limits.filter((l) => l.limitKey !== key);
      const unit = old?.unit || LIMIT_UNITS[key];
      const perMonth = old?.perMonth ?? false;
      if (v === '') return { ...s, limits: [...rest, { limitKey: key, limitValue: null, unit: '', perMonth, label: 'Không giới hạn' }] };
      const n = Math.max(0, Number(v) || 0);
      return {
        ...s,
        limits: [
          ...rest,
          { limitKey: key, limitValue: n, unit, perMonth, label: `Tối đa ${n.toLocaleString('vi-VN')} ${unit}${perMonth ? ' / tháng' : ''}` },
        ],
      };
    });
  const setPrice = (c: Cycle, v: string) =>
    setP((s) => ({ ...s, prices: s.prices.map((x) => (x.cycle === c ? { ...x, price: Math.max(0, Number(v) || 0) } : x)) }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNew && !/^[a-z0-9_]{2,30}$/.test(p.code)) return setError('Mã gói gồm 2–30 ký tự a–z, 0–9 hoặc _.');
    if (!p.name.trim()) return setError('Nhập tên gói.');
    onSave({ ...p, name: p.name.trim() });
  };

  return (
    <>
      <DrawerBody>
        <form id="plan-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          {isNew && (
            <Input
              label="Mã gói *"
              placeholder="vd: pt2 (không đổi được sau khi tạo)"
              value={p.code}
              onChange={(e) => setP({ ...p, code: e.target.value.trim().toLowerCase() })}
              fullWidth
            />
          )}
          <Input label="Tên gói *" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} error={error} fullWidth />
          <Textarea label="Mô tả ngắn" rows={2} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} fullWidth />

          <DrawerSection title="Giá trọn bộ (đ)">
            <div className="grid grid-cols-2 gap-3">
              {CYCLES.map((c) => (
                <Input
                  key={c.value}
                  label={c.label}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={String(priceOf(p, c.value))}
                  onChange={(e) => setPrice(c.value, e.target.value)}
                  fullWidth
                />
              ))}
            </div>
          </DrawerSection>

          <Input
            label="Giảm khi mua tháng đầu (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            value={String(p.firstMonthOffPct)}
            onChange={(e) => setP({ ...p, firstMonthOffPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
            fullWidth
          />

          {
            <DrawerSection title="Hạn mức (để trống = không giới hạn)">
              <div className="grid grid-cols-2 gap-3">
                {modules
                  .filter((m) => LIMIT_UNITS[m.key])
                  .map((m) => (
                    <Input
                      key={m.key}
                      label={`${moduleShortName(m.key, m.name)} (${LIMIT_UNITS[m.key]})`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={p.limits.some((l) => l.limitKey === m.key) ? String(capOf(p, m.key) ?? '') : ''}
                      onChange={(e) => setLimit(m.key, e.target.value)}
                      fullWidth
                    />
                  ))}
              </div>
            </DrawerSection>
          }

          <DrawerSection title="Bán ra">
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">Đang bán</span>
                <span className="block text-xs text-slate-500">Tắt để ẩn gói khỏi danh sách chọn. Doanh nghiệp đang dùng vẫn giữ nguyên.</span>
              </span>
              <Switch checked={p.active} onChange={(e) => setP({ ...p, active: e.target.checked })} />
            </label>
          </DrawerSection>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onCancel}>
            Hủy
          </Button>
          <Button type="submit" form="plan-form" loading={saving} className="flex-1 md:flex-none">
            {isNew ? 'Tạo gói' : 'Lưu gói'}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Số tiền tiết kiệm so với mua từng tháng, kèm % giảm
const savedText = (plan: Plan, c: (typeof CYCLES)[number]) => {
  const month = priceOf(plan, 'm');
  if (c.months === 1 || month === 0) return '—';
  return `${priceText(month * c.months - priceOf(plan, c.value))} (${c.off.replace('giảm ', '')})`;
};

// Xem nhanh một gói; bấm Sửa thì chính drawer chuyển sang form
export function PlanDrawer({ plan, modules, saving, onClose, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const isNew = plan?.id === 0;
  const close = () => {
    setEditing(false);
    onClose();
  };
  const title = isNew ? 'Thêm gói' : (plan?.name ?? 'Gói');

  return (
    <Drawer isOpen={!!plan} onClose={close} label={title} width={640}>
      <DrawerHeader
        compact
        title={title}
        onClose={close}
        actions={
          !editing && plan && !isNew ? (
            <button
              type="button"
              aria-label="Sửa gói"
              onClick={() => setEditing(true)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-600 active:bg-slate-900/10 md:size-9 md:hover:bg-slate-900/10"
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
          ) : undefined
        }
      />
      {plan &&
        (editing || isNew ? (
          <PlanForm
            key={plan.id}
            draft={plan}
            modules={modules}
            onCancel={() => (isNew ? close() : setEditing(false))}
            saving={saving}
            onSave={async (p) => {
              const ok = await onSave(p.id, {
                code: isNew ? p.code : undefined,
                name: p.name,
                description: p.description,
                sortOrder: p.sortOrder,
                firstMonthOffPct: p.firstMonthOffPct,
                active: p.active,
                prices: p.prices,
                limits: p.limits,
              });
              if (ok) close();
            }}
          />
        ) : (
          <DrawerBody>
            <div className="flex flex-col gap-6 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Tag tone={plan.active ? 'green' : 'slate'}>{plan.active ? 'Đang bán' : 'Ngừng bán'}</Tag>
                <span className="text-sm text-slate-600">{plan.description}</span>
              </div>

              <section aria-labelledby="plan-price">
                <h3 id="plan-price" className="mb-2 text-sm font-medium text-slate-900">
                  Giá trọn bộ
                </h3>
                <table className="w-full text-sm">
                  <caption className="sr-only">Giá theo chu kỳ</caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                      <th scope="col" className="py-2 pr-3 font-normal">
                        Chu kỳ
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-normal">
                        Giá
                      </th>
                      <th scope="col" className="py-2 pr-3 text-right font-normal">
                        Tiết kiệm
                      </th>
                      {hasTax(plan) && (
                        <th scope="col" className="py-2 text-right font-normal">
                          Phụ thu kế toán có thuế
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {CYCLES.map((c) => (
                      <tr key={c.value}>
                        <th scope="row" className="py-2.5 pr-3 text-left font-normal text-slate-600">
                          {c.label}
                        </th>
                        <td className="py-2.5 pr-3 text-right font-medium text-slate-900">{priceText(priceOf(plan, c.value))}</td>
                        <td className="py-2.5 pr-3 text-right text-slate-600">{savedText(plan, c)}</td>
                        {hasTax(plan) && (
                          <td className="py-2.5 text-right text-slate-600">
                            {(taxOf(plan, c.value) ?? 0) > 0 ? `+${priceText(taxOf(plan, c.value))}` : '—'}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {plan.firstMonthOffPct > 0 && priceOf(plan, 'm') > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Mua tháng đầu: {priceText(Math.round((priceOf(plan, 'm') * (100 - plan.firstMonthOffPct)) / 100))} (giảm {plan.firstMonthOffPct}{' '}
                    %)
                  </p>
                )}
              </section>

              <section aria-labelledby="plan-limits">
                <h3 id="plan-limits" className="mb-2 text-sm font-medium text-slate-900">
                  Hạn mức theo phân hệ
                </h3>
                <table className="w-full text-sm">
                  <caption className="sr-only">Hạn mức theo phân hệ</caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                      <th scope="col" className="py-2 pr-3 font-normal">
                        Phân hệ
                      </th>
                      <th scope="col" className="py-2 font-normal">
                        Hạn mức
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {modules.map((m) => (
                      <tr key={m.key}>
                        <th scope="row" className="py-2.5 pr-3 text-left font-normal text-slate-600">
                          {moduleShortName(m.key, m.name)}
                        </th>
                        <td className="py-2.5 text-slate-900">{limitLabel(plan, m.key)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          </DrawerBody>
        ))}
    </Drawer>
  );
}
