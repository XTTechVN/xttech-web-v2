'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Settings } from 'lucide-react';
import { Input } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, Select } from '@/components-remake';
import { getPricingSettings, updatePricingSettings } from '@/actions';
import type { PricingPlan, PricingSettings } from '@/types';

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

function TrialForm({
  initial,
  plans,
  saving,
  onClose,
  onSave,
}: {
  initial: PricingSettings;
  plans: PricingPlan[];
  saving: boolean;
  onClose: () => void;
  onSave: (s: PricingSettings) => void;
}) {
  const [planId, setPlanId] = useState(String(initial.trialPlanId));
  const [days, setDays] = useState(String(initial.trialDays));
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(days);
    if (!Number.isInteger(n) || n < 0 || n > 365) return setError('Nhập số ngày từ 0 đến 365.');
    onSave({ trialPlanId: Number(planId), trialDays: n });
  };

  return (
    <>
      <DrawerHeader compact title="Gói dùng thử" onClose={onClose} />
      <DrawerBody>
        <form id="trial-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <p className="text-sm text-slate-600">
            Doanh nghiệp đăng ký thành công sẽ được cấp gói này trong số ngày dưới đây. Chỉ áp dụng cho doanh nghiệp đăng ký sau khi lưu.
          </p>
          <DrawerSection>
            <Select
              label="Gói được dùng thử"
              value={planId}
              onChange={setPlanId}
              options={plans.filter((p) => p.active || p.id === initial.trialPlanId).map((p) => ({ value: String(p.id), label: p.name }))}
            />
            <Input
              label="Số ngày dùng thử"
              type="number"
              inputMode="numeric"
              min={0}
              max={365}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              error={error}
              fullWidth
            />
          </DrawerSection>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="trial-form" loading={saving} className="flex-1 md:flex-none">
            Lưu
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Nút mở form cấu hình gói và số ngày dùng thử; hết dùng thử doanh nghiệp về gói Cu
export function TrialSettings({ plans }: { plans: PricingPlan[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: ['pricing', 'settings'], queryFn: getPricingSettings });
  const save = useMutation({
    mutationFn: updatePricingSettings,
    onSuccess: () => {
      toast.success('Đã lưu cấu hình dùng thử');
      qc.invalidateQueries({ queryKey: ['pricing', 'settings'] });
      setOpen(false);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  if (!q.data) return null;

  return (
    <>
      <Button variant="outline" icon={<Settings size={18} />} iconOnly="mobile" onClick={() => setOpen(true)}>
        Cấu hình dùng thử
      </Button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} label="Gói dùng thử">
        {open && <TrialForm initial={q.data} plans={plans} saving={save.isPending} onClose={() => setOpen(false)} onSave={(s) => save.mutate(s)} />}
      </Drawer>
    </>
  );
}
