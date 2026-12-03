'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Input, Switch, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, Tag } from '@/components-remake';
import { CYCLES, MODULES, priceText, type Cycle, type Plan } from './plan-data';

interface Props {
  plan: Plan | null;
  onClose: () => void;
  onSave: (plan: Plan) => void;
}

function PlanForm({ draft, onSave, onCancel }: { draft: Plan; onSave: (p: Plan) => void; onCancel: () => void }) {
  const [p, setP] = useState<Plan>(draft);
  const [error, setError] = useState('');
  const setPrice = (c: Cycle, v: string) => setP((s) => ({ ...s, price: { ...s.price, [c]: Math.max(0, Number(v) || 0) } }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!p.name.trim()) return setError('Nhập tên gói.');
    onSave({ ...p, name: p.name.trim() });
  };

  return (
    <>
      <DrawerBody>
        <form id="plan-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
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
                  value={String(p.price[c.value])}
                  onChange={(e) => setPrice(c.value, e.target.value)}
                  fullWidth
                />
              ))}
            </div>
          </DrawerSection>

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
          <Button type="submit" form="plan-form" className="flex-1 md:flex-none">
            Lưu gói
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

const cycleExtra = (plan: Plan, c: (typeof CYCLES)[number]) => {
  if (c.months === 1 || plan.price.m === 0) return '';
  const original = plan.price.m * c.months;
  return `Gốc ${priceText(original)}, tiết kiệm ${priceText(original - plan.price[c.value])} (${c.off})`;
};

// Xem nhanh một gói; bấm Sửa thì chính drawer chuyển sang form
export function PlanDrawer({ plan, onClose, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const close = () => {
    setEditing(false);
    onClose();
  };
  const title = plan?.name ?? 'Gói';

  return (
    <Drawer isOpen={!!plan} onClose={close} label={title}>
      <DrawerHeader
        compact
        title={title}
        onClose={close}
        actions={
          !editing && plan ? (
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
        (editing ? (
          <PlanForm
            key={plan.id}
            draft={plan}
            onCancel={() => setEditing(false)}
            onSave={(p) => {
              onSave(p);
              close();
            }}
          />
        ) : (
          <DrawerBody>
            <div className="pt-4">
              <DrawerSection>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={plan.active ? 'green' : 'slate'}>{plan.active ? 'Đang bán' : 'Ngừng bán'}</Tag>
                  <span className="text-sm text-slate-600">{plan.description}</span>
                </div>
              </DrawerSection>
              <DrawerSection title="Giá trọn bộ">
                <dl className="flex flex-col gap-3">
                  {CYCLES.map((c) => (
                    <InfoRow key={c.value} label={c.label}>
                      <span className="block">{priceText(plan.price[c.value])}</span>
                      {cycleExtra(plan, c) && <span className="block text-xs text-slate-500">{cycleExtra(plan, c)}</span>}
                    </InfoRow>
                  ))}
                  {plan.firstMonthOff > 0 && (
                    <InfoRow label="Mua tháng đầu">
                      {priceText(Math.round((plan.price.m * (100 - plan.firstMonthOff)) / 100))} (giảm {plan.firstMonthOff} %)
                    </InfoRow>
                  )}
                </dl>
              </DrawerSection>
              {plan.taxSurcharge && (
                <DrawerSection title="Phụ thu kế toán có thuế">
                  <dl className="flex flex-col gap-3">
                    {CYCLES.map((c) => (
                      <InfoRow key={c.value} label={c.label}>
                        {plan.taxSurcharge && plan.taxSurcharge[c.value] > 0 ? `+${priceText(plan.taxSurcharge[c.value])}` : '0 đ'}
                      </InfoRow>
                    ))}
                  </dl>
                </DrawerSection>
              )}
              <DrawerSection title="Hạn mức theo phân hệ">
                <dl className="flex flex-col gap-3">
                  {MODULES.map((m, i) => (
                    <InfoRow key={m.key} label={m.label}>
                      {plan.limits[i]}
                    </InfoRow>
                  ))}
                </dl>
              </DrawerSection>
            </div>
          </DrawerBody>
        ))}
    </Drawer>
  );
}
