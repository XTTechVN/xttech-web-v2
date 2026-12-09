'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createSupplierPriceList, getWarehouseSuppliers, updateSupplierPriceList } from '@/actions';
import { Input, Switch, Textarea } from '@/components';
import { Button, DateTimeField, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Select } from '@/components-remake';
import { SupplierFormDrawer } from '@/components/warehouse/supplier-form';
import { useCan } from '@/hooks';
import type { SupplierPriceListDetail, SupplierPriceListHeader } from '@/types';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import queryClient from '@/utils/query';
import {
  EMPTY_PRICE_LIST_FORM,
  PRICE_LIST_DETAIL_KEY,
  PRICE_LIST_KEY,
  PRICE_LIST_STATS_KEY,
  type PriceListFormState,
} from '../_constants/supplier-price-lists.constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Có giá trị = sửa đầu bảng giá nháp; null = tạo mới */
  initialData: SupplierPriceListDetail | null;
  /** Chọn sẵn NCC khi tạo mới */
  defaultSupplierId?: number | null;
  onSaved: (detail: SupplierPriceListDetail) => void;
}

const blankToNull = (v: string) => (v.trim() ? v.trim() : null);

const toForm = (d: SupplierPriceListDetail | null): PriceListFormState =>
  d
    ? {
        supplierId: String(d.supplierId),
        code: d.code,
        name: d.name,
        effectiveFrom: d.effectiveFrom ?? '',
        effectiveTo: d.effectiveTo ?? '',
        includesVat: d.includesVat,
        includesShipping: d.includesShipping,
        includesInstallation: d.includesInstallation,
        leadTimeNote: d.leadTimeNote ?? '',
        paymentTerms: d.paymentTerms ?? '',
        warrantyNote: d.warrantyNote ?? '',
        note: d.note ?? '',
      }
    : EMPTY_PRICE_LIST_FORM;

const toHeader = (f: PriceListFormState): SupplierPriceListHeader => ({
  code: f.code.trim(),
  name: f.name.trim(),
  effectiveFrom: blankToNull(f.effectiveFrom),
  effectiveTo: blankToNull(f.effectiveTo),
  includesVat: f.includesVat,
  includesShipping: f.includesShipping,
  includesInstallation: f.includesInstallation,
  leadTimeNote: blankToNull(f.leadTimeNote),
  paymentTerms: blankToNull(f.paymentTerms),
  warrantyNote: blankToNull(f.warrantyNote),
  note: blankToNull(f.note),
});

export function PriceListFormDrawer(props: Props) {
  return <PriceListFormDrawerInner key={`${props.initialData?.id ?? `new${props.defaultSupplierId ?? ''}`}-${props.initialData?.revision ?? 0}-${props.isOpen ? 'open' : 'closed'}`} {...props} />;
}

function PriceListFormDrawerInner({ isOpen, onClose, initialData, defaultSupplierId, onSaved }: Props) {
  const isEdit = !!initialData;
  const { can } = useCan();
  const [addingSupplier, setAddingSupplier] = useState(false);
  const [form, setForm] = useState<PriceListFormState>(() => ({
    ...toForm(initialData),
    ...(!initialData && defaultSupplierId ? { supplierId: String(defaultSupplierId) } : {}),
  }));
  const set = <K extends keyof PriceListFormState>(key: K, value: PriceListFormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const suppliersQuery = useQuery({
    queryKey: ['warehouse-suppliers', 'door_set'],
    queryFn: () => getWarehouseSuppliers({ supplier_type: 'door_set', is_active: true, limit: 200 }),
    enabled: isOpen && !isEdit,
  });

  const save = useMutation({
    mutationFn: () => {
      const header = toHeader(form);
      return initialData
        ? updateSupplierPriceList(initialData.id, { revision: initialData.revision, ...header })
        : createSupplierPriceList({ supplierId: Number(form.supplierId), ...header });
    },
    onSuccess: (detail) => {
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY, detail.id] });
      toast.success(isEdit ? 'Đã cập nhật thông tin bảng giá' : 'Đã tạo bảng giá nháp');
      onSaved(detail);
    },
    onError: (e) => toast.error(getPriceListErrorMessage(e, 'Không thể lưu bảng giá')),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isEdit && !form.supplierId) return toast.error('Vui lòng chọn nhà cung cấp');
    if (!form.code.trim()) return toast.error('Vui lòng nhập mã bảng giá');
    if (!form.name.trim()) return toast.error('Vui lòng nhập tên bảng giá');
    if (form.effectiveFrom && form.effectiveTo && form.effectiveTo < form.effectiveFrom) {
      return toast.error('Ngày hết hiệu lực phải sau ngày bắt đầu');
    }
    save.mutate();
  };

  const title = isEdit ? `Sửa thông tin bảng giá ${initialData?.code}` : 'Thêm bảng giá nhà cung cấp';
  const suppliers = suppliersQuery.data?.items ?? [];

  return (
    <>
      <Drawer isOpen={isOpen} onClose={onClose} label={title} width={600}>
        <DrawerHeader compact title={title} onClose={onClose} />
        <DrawerBody>
          <form id="price-list-form" onSubmit={submit} className="grid grid-cols-1 gap-4 py-4 md:grid-cols-2">
            <div className="md:col-span-2">
              {isEdit ? (
                <Input label="Nhà cung cấp" value={initialData?.supplier?.name ?? ''} disabled readOnly />
              ) : (
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Select
                      side
                      label="Nhà cung cấp cửa nguyên bộ *"
                      value={form.supplierId}
                      onChange={(v) => set('supplierId', v)}
                      loading={suppliersQuery.isLoading}
                      options={suppliers.map((s) => ({ value: String(s.id), label: s.name, hint: s.phone || undefined }))}
                      placeholder="Chọn nhà cung cấp"
                    />
                  </div>
                  {can('warehouse_supplier:create') && (
                    <Button variant="outline" icon={<Plus size={16} />} iconOnly="mobile" onClick={() => setAddingSupplier(true)}>
                      Tạo nhanh NCC
                    </Button>
                  )}
                </div>
              )}
            </div>
            <Input label="Mã bảng giá *" value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="VD: LUSSO-2026" maxLength={60} required />
            <Input label="Tên bảng giá *" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="VD: Bảng giá đại lý Lusso 2026" maxLength={255} required />
            <DateTimeField label="Hiệu lực từ" value={form.effectiveFrom} onChange={(v) => set('effectiveFrom', v)} />
            <DateTimeField label="Hiệu lực đến" value={form.effectiveTo} onChange={(v) => set('effectiveTo', v)} min={form.effectiveFrom || undefined} />

            <fieldset className="grid gap-2 md:col-span-2">
              <legend className="mb-1 text-xs font-semibold text-slate-700">Giá NCC đã gồm (chỉ là nhãn, không đổi cách tính)</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-control border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                <Switch label="VAT" checked={form.includesVat} onChange={(e) => set('includesVat', e.target.checked)} />
                <Switch label="Vận chuyển" checked={form.includesShipping} onChange={(e) => set('includesShipping', e.target.checked)} />
                <Switch label="Lắp đặt" checked={form.includesInstallation} onChange={(e) => set('includesInstallation', e.target.checked)} />
              </div>
            </fieldset>

            <Input label="Thời gian sản xuất" value={form.leadTimeNote} onChange={(e) => set('leadTimeNote', e.target.value)} placeholder="VD: 15-20 ngày" />
            <Input label="Điều kiện thanh toán" value={form.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} />
            <div className="md:col-span-2">
              <Input label="Bảo hành" value={form.warrantyNote} onChange={(e) => set('warrantyNote', e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <Textarea label="Ghi chú" fullWidth rows={3} value={form.note} onChange={(e) => set('note', e.target.value)} />
            </div>
          </form>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="flex-1 md:flex-none" disabled={save.isPending} onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" form="price-list-form" className="flex-1 md:flex-none" loading={save.isPending}>
              {isEdit ? 'Lưu thay đổi' : 'Tạo bản nháp'}
            </Button>
          </div>
        </DrawerFooter>
      </Drawer>

      {/* Đặt ngoài <form> bảng giá để sự kiện gửi của form nhà cung cấp không dính vào */}
      <SupplierFormDrawer
        isOpen={addingSupplier}
        onClose={() => setAddingSupplier(false)}
        lockedType="door_set"
        onCreated={(s) => {
          queryClient.invalidateQueries({ queryKey: ['warehouse-suppliers'] });
          set('supplierId', String(s.id));
        }}
      />
    </>
  );
}
