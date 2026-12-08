'use client';

import { Plus } from 'lucide-react';
import { IconAction, Select } from '@/components-remake';
import type { WarehouseSupplier } from '@/types';

interface Props {
  value: string;
  suppliers: WarehouseSupplier[];
  error?: string;
  onChange: (supplierId: string) => void;
  onAdd: () => void;
}

// Ô chọn nhà cung cấp của phiếu kho, kèm nút thêm nhanh
export function ReceiptSupplierField({ value, suppliers, error, onChange, onAdd }: Props) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Select
            label="Nhà cung cấp *"
            value={value}
            options={suppliers
              .filter((s) => s.supplierType !== 'door_set' && s.isActive)
              .map((s) => ({ value: String(s.id), label: s.name, hint: s.phone }))}
            onChange={onChange}
            placeholder="Chọn nhà cung cấp"
          />
        </div>
        <IconAction label="Thêm nhà cung cấp mới" className="border border-slate-200" onClick={onAdd}>
          <Plus size={18} />
        </IconAction>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
