'use client';

import { useState } from 'react';
import { sendGlassOrderToSupplier } from '@/actions';
import { InvoiceSupplierSelect } from '@/components/finance/tax-invoice/invoice-supplier-select';
import { DateTimeField, Drawer } from '@/components-remake';
import type { GlassOrderListItem } from '@/types';
import { GlassOrderForm } from './glass-order-form';

interface Props {
  order: GlassOrderListItem | null;
  onClose: () => void;
}

function SendForm({ order, onClose }: { order: NonNullable<Props['order']>; onClose: () => void }) {
  const [supplierId, setSupplierId] = useState<number | null>(order.supplierId ?? null);
  const [expectedDate, setExpectedDate] = useState(order.expectedDate ?? '');

  return (
    <GlassOrderForm
      title="Gửi đơn"
      orderCode={order.code}
      submitLabel="Gửi nhà máy"
      successMessage="Đã gửi đơn kính cho nhà máy."
      errorMessage="Lỗi gửi đơn cho nhà máy"
      onSubmit={() => sendGlassOrderToSupplier(order.projectId, order.id, { supplierId, expectedDate: expectedDate || null })}
      onClose={onClose}
    >
      <InvoiceSupplierSelect
        value={supplierId}
        currentName={order.supplierName}
        emptyLabel={order.supplierId ? null : 'Chưa chọn'}
        onChange={(s) => setSupplierId(s?.id ?? null)}
      />
      <DateTimeField label="Ngày dự kiến về" value={expectedDate} onChange={setExpectedDate} />
    </GlassOrderForm>
  );
}

export function SendGlassOrderDrawer({ order, onClose }: Props) {
  return (
    <Drawer isOpen={!!order} onClose={onClose} label="Gửi đơn kính cho nhà máy">
      {order && <SendForm key={order.id} order={order} onClose={onClose} />}
    </Drawer>
  );
}
