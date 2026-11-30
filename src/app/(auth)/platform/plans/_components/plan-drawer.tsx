'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Input, Switch, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, Tag } from '@/components-remake';
import { FEATURE_FIELDS, LIMIT_FIELDS, limitText, priceText, type Limit, type Plan, type PlanFeatures, type PlanLimits } from './plan-data';

interface Props {
  /** null + isOpen = thêm gói mới */
  plan: Plan | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (plan: Plan) => void;
}

const BLANK: Plan = {
  id: 0,
  name: '',
  description: '',
  priceMonthly: 0,
  limits: { users: 5, projects: 10, storageGb: 5, roles: 2 },
  features: { mobile: false, excel: false, gps: false },
  active: true,
  orgCount: 0,
};

function PlanForm({ draft, onSave, onCancel }: { draft: Plan; onSave: (p: Plan) => void; onCancel: () => void }) {
  const [p, setP] = useState<Plan>(draft);
  const [price, setPrice] = useState(String(draft.priceMonthly || ''));
  const [error, setError] = useState('');
  const setLimit = (k: keyof PlanLimits, v: Limit) => setP((s) => ({ ...s, limits: { ...s.limits, [k]: v } }));
  const setFeature = (k: keyof PlanFeatures, v: boolean) => setP((s) => ({ ...s, features: { ...s.features, [k]: v } }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!p.name.trim()) return setError('Nhập tên gói.');
    onSave({ ...p, name: p.name.trim(), priceMonthly: Number(price) || 0 });
  };

  return (
    <>
      <DrawerBody>
        <form id="plan-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <Input label="Tên gói *" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} error={error} fullWidth />
          <Textarea label="Mô tả ngắn" rows={2} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} fullWidth />
          <Input
            label="Giá mỗi tháng (đ)"
            type="number"
            inputMode="numeric"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            fullWidth
          />

          <DrawerSection title="Hạn mức">
            {LIMIT_FIELDS.map((f) => {
              const unlimited = p.limits[f.key] === null;
              return (
                <div key={f.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
                  <Input
                    label={`${f.label} (${f.unit})`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    disabled={unlimited}
                    value={unlimited ? '' : String(p.limits[f.key] ?? '')}
                    placeholder={unlimited ? 'Không giới hạn' : ''}
                    onChange={(e) => setLimit(f.key, e.target.value === '' ? 0 : Number(e.target.value))}
                    fullWidth
                  />
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="size-5 accent-primary"
                      checked={unlimited}
                      onChange={(e) => setLimit(f.key, e.target.checked ? null : 0)}
                    />
                    Không giới hạn
                  </label>
                </div>
              );
            })}
          </DrawerSection>

          <DrawerSection title="Tính năng">
            {FEATURE_FIELDS.map((f) => (
              <label key={f.key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{f.label}</span>
                  <span className="block text-xs text-slate-500">{f.hint}</span>
                </span>
                <Switch checked={p.features[f.key]} onChange={(e) => setFeature(f.key, e.target.checked)} />
              </label>
            ))}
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

// Xem nhanh một gói; bấm Sửa thì chính drawer chuyển sang form
export function PlanDrawer({ plan, isOpen, onClose, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const creating = isOpen && !plan;
  const form = creating || editing;
  const close = () => {
    setEditing(false);
    onClose();
  };
  const title = creating ? 'Thêm gói' : (plan?.name ?? 'Gói');

  return (
    <Drawer isOpen={isOpen} onClose={close} label={title}>
      <DrawerHeader
        compact
        title={title}
        onClose={close}
        actions={
          !form && plan ? (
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
      {form ? (
        <PlanForm
          key={plan?.id ?? 'new'}
          draft={plan ?? BLANK}
          onCancel={() => (creating ? close() : setEditing(false))}
          onSave={(p) => {
            onSave(p);
            close();
          }}
        />
      ) : (
        plan && (
          <DrawerBody>
            <div className="pt-4">
              <DrawerSection>
                <div className="flex flex-wrap items-center gap-2">
                  <Tag tone={plan.active ? 'green' : 'slate'}>{plan.active ? 'Đang bán' : 'Ngừng bán'}</Tag>
                  <span className="text-sm text-slate-600">{plan.description}</span>
                </div>
                <dl className="flex flex-col gap-3">
                  <InfoRow label="Giá">{priceText(plan.priceMonthly)} / tháng</InfoRow>
                  <InfoRow label="Đang dùng">{plan.orgCount} doanh nghiệp</InfoRow>
                </dl>
              </DrawerSection>
              <DrawerSection title="Hạn mức">
                <dl className="flex flex-col gap-3">
                  {LIMIT_FIELDS.map((f) => (
                    <InfoRow key={f.key} label={f.label}>
                      {limitText(plan.limits[f.key], f.unit)}
                    </InfoRow>
                  ))}
                </dl>
              </DrawerSection>
              <DrawerSection title="Tính năng">
                <dl className="flex flex-col gap-3">
                  {FEATURE_FIELDS.map((f) => (
                    <InfoRow key={f.key} label={f.label}>
                      {plan.features[f.key] ? 'Có' : 'Không'}
                    </InfoRow>
                  ))}
                </dl>
              </DrawerSection>
            </div>
          </DrawerBody>
        )
      )}
    </Drawer>
  );
}
