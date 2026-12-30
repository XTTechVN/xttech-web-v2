'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { Input, Switch, Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, SearchField, Select, Tag } from '@/components-remake';
import { DataTable, type Column } from '@/components-remake/data-table';
import { TabState } from '@/components-remake/tab-state';
import { useDebounce } from '@/hooks';
import { createPricingAddon, getPricingAddons, getPricingModules, updatePricingAddon } from '@/actions';
import { moduleShortName } from '@/utils';
import type { PricingAddon, PricingAddonInput, PricingModule } from '@/types';
import { priceText } from './plan-data';

const errorText = (e: unknown) => (e as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Không lưu được, thử lại sau';

const blank = (moduleKey: string): PricingAddonInput => ({
  moduleKey,
  limitKey: moduleKey,
  unitLabel: '',
  quantity: 1,
  priceMonth: 0,
  description: '',
  active: true,
});

function AddonForm({
  addon,
  modules,
  saving,
  onClose,
  onSave,
}: {
  addon: PricingAddon | null;
  modules: PricingModule[];
  saving: boolean;
  onClose: () => void;
  onSave: (d: PricingAddonInput) => void;
}) {
  const [d, setD] = useState<PricingAddonInput>(addon ?? blank(modules[0]?.key ?? ''));
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.moduleKey) return setError('Chọn phân hệ.');
    if (!d.unitLabel.trim()) return setError('Nhập tên mục mua thêm, ví dụ "+3 nhân sự".');
    if (d.quantity < 1) return setError('Số lượng cộng thêm phải từ 1.');
    onSave({ ...d, limitKey: d.moduleKey, unitLabel: d.unitLabel.trim() });
  };

  return (
    <>
      <DrawerHeader compact title={addon ? 'Sửa mục mua thêm' : 'Thêm mục mua thêm'} onClose={onClose} />
      <DrawerBody>
        <form id="addon-form" onSubmit={submit} className="flex flex-col gap-4 pt-4">
          <Select
            label="Phân hệ"
            value={d.moduleKey}
            onChange={(v) => setD({ ...d, moduleKey: v })}
            options={modules.map((m) => ({ value: m.key, label: moduleShortName(m.key, m.name) }))}
          />
          <Input
            label="Tên mục *"
            placeholder="vd: +3 nhân sự"
            value={d.unitLabel}
            onChange={(e) => setD({ ...d, unitLabel: e.target.value })}
            error={error}
            fullWidth
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Cộng thêm hạn mức"
              type="number"
              inputMode="numeric"
              min={1}
              value={String(d.quantity)}
              onChange={(e) => setD({ ...d, quantity: Math.max(0, Number(e.target.value) || 0) })}
              fullWidth
            />
            <Input
              label="Giá mỗi tháng (đ)"
              type="number"
              inputMode="numeric"
              min={0}
              value={String(d.priceMonth)}
              onChange={(e) => setD({ ...d, priceMonth: Math.max(0, Number(e.target.value) || 0) })}
              fullWidth
            />
          </div>
          <Textarea label="Khi nào nên mua" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} fullWidth />
          <DrawerSection title="Bán ra">
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">Đang bán</span>
                <span className="block text-xs text-slate-500">Tắt để ngừng bán. Doanh nghiệp đã mua vẫn giữ nguyên.</span>
              </span>
              <Switch checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />
            </label>
          </DrawerSection>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="addon-form" loading={saving} className="flex-1 md:flex-none">
            {addon ? 'Lưu' : 'Thêm'}
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}

// Gói mua thêm theo tháng, dùng chung mọi hạng gói: xem, thêm, sửa, bật/tắt bán
export function AddonsTab() {
  const qc = useQueryClient();
  const addons = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  // 'new' = form thêm; số = id mục đang sửa
  const [open, setOpen] = useState<'new' | number | null>(null);
  const [search, setSearch] = useState('');
  const term = useDebounce(search.trim().toLowerCase(), 300);
  const all = addons.data ?? [];
  const moduleName = (key: string) => moduleShortName(key, modules.data?.find((m) => m.key === key)?.name);
  const rows = term ? all.filter((a) => [moduleName(a.moduleKey), a.unitLabel, a.description].some((t) => t.toLowerCase().includes(term))) : all;
  const editing = typeof open === 'number' ? (all.find((a) => a.id === open) ?? null) : null;

  const save = useMutation({
    mutationFn: (d: PricingAddonInput) => (editing ? updatePricingAddon(editing.id, d) : createPricingAddon(d)),
    onSuccess: () => {
      toast.success(editing ? 'Đã lưu mục mua thêm' : 'Đã thêm mục mua thêm');
      qc.invalidateQueries({ queryKey: ['pricing', 'addons'] });
      setOpen(null);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const columns: Column<PricingAddon>[] = [
    {
      key: 'label',
      header: 'Phân hệ',
      className: 'max-w-72',
      render: (a) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium text-slate-900">{moduleName(a.moduleKey)}</span>
          <span className="block truncate text-xs text-slate-500">{a.unitLabel}</span>
        </span>
      ),
    },
    { key: 'price', header: 'Giá mỗi tháng', className: 'tabular-nums', render: (a) => priceText(a.priceMonth) },
    {
      key: 'effect',
      header: 'Khi nào nên mua',
      wide: true,
      className: 'max-w-96',
      render: (a) => <span className="block truncate text-slate-600">{a.description}</span>,
    },
    { key: 'status', header: 'Trạng thái', render: (a) => <Tag tone={a.active ? 'green' : 'slate'}>{a.active ? 'Đang bán' : 'Ngừng bán'}</Tag> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <SearchField value={search} onChange={setSearch} label="Tìm mục mua thêm" placeholder="Phân hệ hoặc tên gói" />
        <Button
          className="ml-auto flex-none"
          icon={<Plus size={18} />}
          iconOnly="mobile"
          disabled={!modules.data?.length}
          onClick={() => setOpen('new')}
        >
          Thêm mục
        </Button>
      </div>
      <TabState
        loading={addons.isLoading}
        error={addons.isError}
        onRetry={() => addons.refetch()}
        empty={rows.length === 0}
        emptyText={term ? 'Không có mục mua thêm nào khớp.' : 'Chưa có mục mua thêm.'}
      >
        <DataTable
          caption="Mua thêm"
          rows={rows}
          rowKey={(a) => a.id}
          columns={columns}
          onOpen={(a) => setOpen(a.id)}
          card={(a) => (
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-slate-900">{moduleName(a.moduleKey)}</p>
                <Tag tone={a.active ? 'green' : 'slate'}>{a.active ? 'Đang bán' : 'Ngừng bán'}</Tag>
              </div>
              <p className="text-sm text-slate-700">
                {a.unitLabel} · <span className="tabular-nums">{priceText(a.priceMonth)}</span> / tháng
              </p>
              <p className="text-xs text-slate-500">{a.description}</p>
            </div>
          )}
        />
      </TabState>
      <Drawer isOpen={open !== null} onClose={() => setOpen(null)} label="Mua thêm">
        {open !== null && modules.data && (
          <AddonForm
            key={String(open)}
            addon={editing}
            modules={modules.data}
            saving={save.isPending}
            onClose={() => setOpen(null)}
            onSave={(d) => save.mutate(d)}
          />
        )}
      </Drawer>
    </div>
  );
}
