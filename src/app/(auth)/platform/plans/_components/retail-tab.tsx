'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Input, Switch } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, Select } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { TabState } from '@/components-remake/tab-state';
import { getPricingModules, getRetailPrices, updateRetailPrices } from '@/actions';
import type { PricingCycle, PricingModule, PricingPlan, RetailPrice } from '@/types';
import { moduleShortName } from '@/utils';
import { CYCLES, priceText } from './plan-data';

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

const TIERS = ['ag', 'au', 'pt'];
// Phân hệ hệ thống chưa chặn gì ở gói miễn phí: bán riêng thì khách không được thêm quyền lợi
const NOT_LIMITED = ['attendance', 'map', 'chat'];

const cellKey = (tier: string, cycle: PricingCycle) => `${tier}-${cycle}`;

function RetailForm({
  module,
  required,
  bundled,
  onPick,
  prices,
  tiers,
  saving,
  onClose,
  onSave,
}: {
  module: PricingModule;
  required: string | null;
  bundled: PricingModule[];
  onPick: (key: string) => void;
  prices: RetailPrice[];
  tiers: PricingPlan[];
  saving: boolean;
  onClose: () => void;
  onSave: (items: RetailPrice[]) => void;
}) {
  const own = prices.filter((p) => p.moduleKey === module.key);
  const [sell, setSell] = useState(own.some((p) => p.price !== null));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(own.map((p) => [cellKey(p.tier, p.cycle), p.price === null ? '' : String(p.price)])),
  );
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cells = tiers.flatMap((t) => CYCLES.map((c) => ({ tier: t.code, cycle: c.value, text: values[cellKey(t.code, c.value)] ?? '' })));
    if (sell && cells.some((c) => c.text === '')) return setError('Nhập đủ giá cho mọi hạng và chu kỳ.');
    onSave(cells.map((c) => ({ moduleKey: module.key, tier: c.tier, cycle: c.cycle, price: sell ? Number(c.text) : null })));
  };

  return (
    <>
      <DrawerHeader compact title={module.name} onClose={onClose} />
      <DrawerBody>
        <form id="retail-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <DrawerSection>
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">Bán riêng</span>
                <span className="block text-xs text-slate-500">
                  {required
                    ? sell
                      ? `Khách phải mua kèm ${required}.`
                      : `Tắt: đi kèm khi mua ${required}.`
                    : sell
                      ? 'Khách chọn mua phân hệ này khi mua lẻ.'
                      : 'Tắt: tặng kèm, khách không phải chọn.'}
                </span>
              </span>
              <Switch checked={sell} onChange={(e) => setSell(e.target.checked)} />
            </label>
            {sell && NOT_LIMITED.includes(module.key) && (
              <p className="text-sm text-amber-700">Gói miễn phí không giới hạn phân hệ này, nên khách mua riêng sẽ không được thêm gì.</p>
            )}
          </DrawerSection>
          {bundled.length > 0 && (
            <DrawerSection title="Tặng kèm">
              {bundled.map((m) => (
                <div key={m.key} className="flex min-h-11 items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm text-slate-900">{m.name}</span>
                  <Button variant="outline" onClick={() => onPick(m.key)}>
                    Đặt giá riêng
                  </Button>
                </div>
              ))}
            </DrawerSection>
          )}
          {sell &&
            tiers.map((t) => (
              <DrawerSection key={t.code} title={`Giá hạng ${t.name} (đ)`}>
                <div className="grid grid-cols-2 gap-3">
                  {CYCLES.map((c) => (
                    <Input
                      key={c.value}
                      label={c.label}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={values[cellKey(t.code, c.value)] ?? ''}
                      onChange={(e) => {
                        setValues({ ...values, [cellKey(t.code, c.value)]: e.target.value });
                        setError('');
                      }}
                      fullWidth
                    />
                  ))}
                </div>
              </DrawerSection>
            ))}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="retail-form" loading={saving} className="flex-1 md:flex-none">
            Lưu
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Giá mua lẻ từng phân hệ theo hạng và chu kỳ
export function RetailTab({ plans }: { plans: PricingPlan[] }) {
  const qc = useQueryClient();
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const prices = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices });
  const [cycle, setCycle] = useState<PricingCycle>('y1');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const tiers = plans.filter((p) => TIERS.includes(p.code));
  const rows = modules.data ?? [];
  const open = rows.find((m) => m.key === openKey) ?? null;

  const save = useMutation({
    mutationFn: updateRetailPrices,
    onSuccess: () => {
      toast.success('Đã lưu giá mua lẻ');
      qc.invalidateQueries({ queryKey: ['pricing', 'retail-prices'] });
      setOpenKey(null);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const requiredName = (m: PricingModule) =>
    m.requiresModuleKey ? moduleShortName(m.requiresModuleKey, rows.find((x) => x.key === m.requiresModuleKey)?.name) : null;
  const isSold = (m: PricingModule) => !!prices.data?.some((p) => p.moduleKey === m.key && p.price !== null);
  // Phân hệ không bán riêng hiện ngay dưới phân hệ nó đi kèm; không đi kèm phân hệ nào thì gom ở dòng cuối
  const sold = rows.filter(isSold);
  const bundledOf = (m: PricingModule) => (isSold(m) ? rows.filter((x) => !isSold(x) && x.requiresModuleKey === m.key) : []);
  const gifts = rows.filter((m) => !isSold(m) && !sold.some((x) => x.key === m.requiresModuleKey));
  const priceAt = (m: PricingModule, tier: string) =>
    priceText(prices.data?.find((p) => p.moduleKey === m.key && p.tier === tier && p.cycle === cycle)?.price ?? null);
  const name = (m: PricingModule) => {
    const extra = bundledOf(m);
    return (
      <span className="block min-w-0">
        <span className="block text-sm font-medium text-slate-900">{m.name}</span>
        {extra.length > 0 && <span className="block text-xs text-slate-500">Tặng kèm: {extra.map((x) => x.name).join(', ')}</span>}
      </span>
    );
  };

  const columns: Column<PricingModule>[] = [
    { key: 'name', header: 'Phân hệ', render: name },
    ...tiers.map((t) => ({ key: t.code, header: t.name, className: 'tabular-nums whitespace-nowrap', render: (m: PricingModule) => priceAt(m, t.code) })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="w-full md:w-44">
        <Select label="Chu kỳ" value={cycle} onChange={(v) => setCycle(v as PricingCycle)} options={CYCLES.map((c) => ({ value: c.value, label: c.label }))} />
      </div>
      <TabState
        loading={modules.isLoading || prices.isLoading}
        error={modules.isError || prices.isError}
        onRetry={() => void Promise.all([modules.refetch(), prices.refetch()])}
        empty={rows.length === 0}
        emptyText="Chưa có phân hệ."
      >
        <DataTable
          caption="Giá mua lẻ phân hệ"
          rows={sold}
          rowKey={(m) => m.key}
          columns={columns}
          onOpen={(m) => setOpenKey(m.key)}
          card={(m) => (
            <div className="flex min-w-0 flex-col gap-1">
              {name(m)}
              <p className="text-xs tabular-nums text-slate-700">
                {tiers.map((t) => `${t.code.toUpperCase()[0]}${t.code.slice(1)} ${priceAt(m, t.code)}`).join(' · ')}
              </p>
            </div>
          )}
        />
        {gifts.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
            <span>Tặng kèm mọi gói:</span>
            {gifts.map((m) => (
              <button key={m.key} type="button" className="min-h-11 font-medium text-primary hover:underline" onClick={() => setOpenKey(m.key)}>
                {m.name}
              </button>
            ))}
          </div>
        )}
      </TabState>
      <Drawer isOpen={!!open} onClose={() => setOpenKey(null)} label="Giá mua lẻ">
        {open && prices.data && (
          <RetailForm
            key={open.key}
            module={open}
            required={requiredName(open)}
            bundled={bundledOf(open)}
            onPick={setOpenKey}
            prices={prices.data}
            tiers={tiers}
            saving={save.isPending}
            onClose={() => setOpenKey(null)}
            onSave={(items) => save.mutate(items)}
          />
        )}
      </Drawer>
    </div>
  );
}
