'use client';

import { useState } from 'react';
import { updateGlassOrderPurchaseInfo } from '@/actions';
import { InvoiceSupplierSelect } from '@/components/finance/tax-invoice/invoice-supplier-select';
import { Drawer } from '@/components-remake';
import type { GlassOrder } from '@/types';
import { AmountField } from './amount-field';
import { GlassOrderForm } from './glass-order-form';

interface Props {
  order: GlassOrder | null;
  onClose: () => void;
}

function PurchaseInfoForm({ order, onClose }: { order: GlassOrder; onClose: () => void }) {
  const [supplierId, setSupplierId] = useState<number | null>(order.supplierId ?? null);
  const savedAmount = Math.round(order.totalAmount);
  const [amount, setAmount] = useState(savedAmount);

  return (
    <GlassOrderForm
      title="Sửa giá mua"
      orderCode={order.code}
      submitLabel="Lưu"
      successMessage="Đã lưu giá mua."
      errorMessage="Lỗi lưu giá mua"
      onSubmit={() =>
        updateGlassOrderPurchaseInfo(order.projectId, order.id, {
          supplierId,
          totalAmount: amount === savedAmount ? order.totalAmount : amount,
        })
      }
      onClose={onClose}
    >
      <InvoiceSupplierSelect
        value={supplierId}
        currentName={order.supplierName}
        emptyLabel="Chưa chọn"
        onChange={(s) => setSupplierId(s?.id ?? null)}
      />
      <AmountField value={amount} onChange={setAmount} referenceAmount={order.referenceAmount} />
    </GlassOrderForm>
  );
}

export function GlassPurchaseInfoDrawer({ order, onClose }: Props) {
  return (
    <Drawer isOpen={!!order} onClose={onClose} label="Sửa giá mua đơn kính">
      {order && <PurchaseInfoForm key={order.id} order={order} onClose={onClose} />}
    </Drawer>
  );
}
