'use client';

import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Input } from '@/components';
import { Select } from '@/components-remake';
import { SupplierFormDrawer } from '@/components/warehouse/supplier-form';
import { useCan } from '@/hooks';
import { CustomerFormDrawer } from '@/components/customer-form';
import { PARTNER_TYPE_OPTIONS } from '@/config/finance';
import type { PartnerType } from '@/types';
import type { VoucherMasterLookups } from './voucher-editor.constants';

const NO_PARTNER_LABEL = '-- Chọn --';

export interface VoucherPartnerFieldsProps {
  partnerType: PartnerType;
  customerId: number | null;
  supplierId: number | null;
  employeeId: string | null;
  contactName: string;
  contactAddress?: string;
  showAddress?: boolean;
  contactLabel?: string;
  lookups: VoucherMasterLookups;
  disabled?: boolean;
  onChange: (patch: {
    partnerType?: PartnerType;
    customerId?: number | null;
    supplierId?: number | null;
    employeeId?: string | null;
    contactName?: string;
    contactAddress?: string;
  }) => void;
}

export function VoucherPartnerFields({
  partnerType,
  customerId,
  supplierId,
  employeeId,
  contactName,
  contactAddress = '',
  showAddress = false,
  contactLabel = 'Người nộp / nhận',
  lookups,
  disabled = false,
  onChange,
}: VoucherPartnerFieldsProps) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const canQuickAdd =
    (partnerType === 'customer' && can('customer:create')) ||
    (partnerType === 'supplier' && can('warehouse_supplier:create'));

  // Chọn ngay đối tượng vừa tạo và làm mới danh sách tra cứu của phiếu
  const handleCreated = (id: number, name: string) => {
    queryClient.invalidateQueries({ queryKey: ['finance', 'lookups'] });
    onChange(
      partnerType === 'customer'
        ? { customerId: id, contactName: name }
        : { supplierId: id, contactName: name },
    );
  };

  const partnerOptions = useMemo(() => {
    if (partnerType === 'customer') {
      return lookups.customers.map((c) => ({ value: String(c.id), label: c.name }));
    }
    if (partnerType === 'supplier') {
      return lookups.suppliers.map((s) => ({ value: String(s.id), label: `${s.code} - ${s.name}` }));
    }
    if (partnerType === 'employee') {
      return lookups.employees.map((e) => ({ value: String(e.id), label: e.fullName }));
    }
    return [];
  }, [partnerType, lookups.customers, lookups.suppliers, lookups.employees]);

  const selectedValue = String(
    (partnerType === 'customer'
      ? customerId
      : partnerType === 'supplier'
        ? supplierId
        : partnerType === 'employee'
          ? employeeId
          : null) || '',
  );

  return (
    <>
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
      <Select
        label="Nhóm đối tượng"
        disabled={disabled}
        value={partnerType}
        options={PARTNER_TYPE_OPTIONS}
        onChange={(value) =>
          onChange({
            partnerType: value as PartnerType,
            customerId: null,
            supplierId: null,
            employeeId: null,
          })
        }
      />

      {partnerType !== 'other' && (
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Select
              label="Đối tượng"
              searchable
              menuMinWidth={320}
              disabled={disabled}
              clearLabel={NO_PARTNER_LABEL}
              placeholder={selectedValue ? 'Chọn đối tượng...' : NO_PARTNER_LABEL}
              value={selectedValue}
              options={partnerOptions}
              onChange={(raw) => {
                const matched = partnerOptions.find((o) => o.value === raw);
                if (partnerType === 'customer') {
                  onChange({
                    customerId: raw ? Number(raw) : null,
                    contactName: matched?.label || contactName,
                  });
                } else if (partnerType === 'supplier') {
                  onChange({
                    supplierId: raw ? Number(raw) : null,
                    contactName: matched?.label || contactName,
                  });
                } else {
                  onChange({
                    employeeId: raw || null,
                    contactName: matched?.label || contactName,
                  });
                }
              }}
            />
          </div>
          {canQuickAdd && (
            <button
              type="button"
              disabled={disabled}
              aria-label={partnerType === 'customer' ? 'Thêm nhanh khách hàng' : 'Thêm nhanh nhà cung cấp'}
              title={partnerType === 'customer' ? 'Thêm nhanh khách hàng' : 'Thêm nhanh nhà cung cấp'}
              onClick={() => setAdding(true)}
              className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-control border border-slate-200 text-slate-600 transition active:scale-95 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 md:size-10 md:hover:bg-slate-50"
            >
              <Plus size={18} />
            </button>
          )}
        </div>
      )}

      <div className={partnerType === 'other' ? (showAddress ? 'sm:col-span-2' : 'sm:col-span-3') : showAddress ? '' : 'sm:col-span-2'}>
        <Input
          label={contactLabel}
          fullWidth
          disabled={disabled}
          value={contactName}
          placeholder="Họ tên người giao dịch..."
          onChange={(e) => onChange({ contactName: e.target.value })}
        />
      </div>

      {showAddress && (
        <Input
          label="Địa chỉ / STK đối tác"
          fullWidth
          disabled={disabled}
          value={contactAddress}
          placeholder="Địa chỉ hoặc STK thụ hưởng..."
          onChange={(e) => onChange({ contactAddress: e.target.value })}
        />
      )}
    </div>
      {partnerType === 'customer' && (
        <CustomerFormDrawer
          isOpen={adding}
          onClose={() => setAdding(false)}
          onCreated={(c) => handleCreated(c.id, c.name)}
        />
      )}
      {partnerType === 'supplier' && (
        <SupplierFormDrawer
          isOpen={adding}
          onClose={() => setAdding(false)}
          onCreated={(sp) => handleCreated(sp.id, `${sp.code} - ${sp.name}`)}
        />
      )}
    </>
  );
}
