'use client';

import { useState } from 'react';
import { receiveGlassOrderDelivery } from '@/actions';
import { InvoiceSupplierSelect } from '@/components/finance/tax-invoice/invoice-supplier-select';
import { Textarea } from '@/components/textarea';
import { WarrantyEvidenceUploader } from '@/components/warranty/warranty-evidence-uploader';
import { DateTimeField, Drawer } from '@/components-remake';
import { useCan, useLocalToday } from '@/hooks';
import type { EvidenceMediaItem, GlassOrderListItem } from '@/types';
import { AmountField } from './amount-field';
import { useGlassOrderDetail } from './glass-order-cache';
import { GlassOrderForm } from './glass-order-form';

interface Props {
  order: GlassOrderListItem | null;
  onClose: () => void;
}

function ReceiveForm({ order, onClose }: { order: NonNullable<Props['order']>; onClose: () => void }) {
  const { can } = useCan();
  const today = useLocalToday();
  const detail = useGlassOrderDetail(order.projectId, order.id);
  const [date, setDate] = useState(today);
  const [supplierId, setSupplierId] = useState<number | null>(order.supplierId ?? null);
  const savedAmount = Math.round(order.totalAmount);
  const [amount, setAmount] = useState(savedAmount);
  const [evidence, setEvidence] = useState<EvidenceMediaItem[]>([]);
  const [note, setNote] = useState('');
  const dateError = !date || date > today ? 'Chọn ngày không sau hôm nay' : undefined;

  return (
    <GlassOrderForm
      title="Nhận kính"
      orderCode={order.code}
      submitLabel="Xác nhận đã nhận"
      successMessage="Đã nhận kính về xưởng."
      errorMessage="Lỗi nhận bàn giao kính"
      disabled={!!dateError}
      onSubmit={() =>
        receiveGlassOrderDelivery(order.projectId, order.id, {
          actualDeliveryDate: date,
          supplierId,
          // Không sửa thì để BE giữ nguyên, tránh ghi đè số lẻ bằng số đã làm tròn
          totalAmount: amount !== savedAmount ? amount : null,
          deliveryEvidenceMedia: evidence.length ? evidence : undefined,
          note: note.trim() || undefined,
        })
      }
      onClose={onClose}
    >
      <DateTimeField label="Ngày nhận" value={date} onChange={setDate} max={today} error={dateError} />
      <InvoiceSupplierSelect
        value={supplierId}
        currentName={order.supplierName}
        emptyLabel={order.supplierId ? null : 'Chưa chọn'}
        onChange={(s) => setSupplierId(s?.id ?? null)}
      />
      <AmountField value={amount} onChange={setAmount} referenceAmount={detail.data?.referenceAmount} />
      {!amount && (
        <p className="rounded-control bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Chưa nhập tiền: vẫn nhận được, nhưng kế toán sẽ thiếu giá kính.
        </p>
      )}
      {can('door_progress:read') && (
        <WarrantyEvidenceUploader projectId={order.projectId} value={evidence} onChange={setEvidence} label="Ảnh / video bằng chứng" />
      )}
      <Textarea label="Ghi chú" fullWidth rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
    </GlassOrderForm>
  );
}

export function ReceiveGlassOrderDrawer({ order, onClose }: Props) {
  return (
    <Drawer isOpen={!!order} onClose={onClose} label="Nhận kính về xưởng">
      {order && <ReceiveForm key={order.id} order={order} onClose={onClose} />}
    </Drawer>
  );
}
