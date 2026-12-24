'use client';

import { useQuery } from '@tanstack/react-query';
import { getAllWarehouseItems, getWarehouseReceipts, getWarehouseSuppliers } from '@/actions/warehouse';
import ReceiptFormModal from '@/components/warehouse/modals/receipt-form-modal';
import type { ReceiptPrefill } from '@/components/warehouse/receipt-form/receipt-rows';
import { useCan } from '@/hooks';
import { findSameInvoiceReceipts, resolveSupplier } from './receipt-checks';

/** Form phiếu nhập kho sẵn có, mở từ hóa đơn với NCC và dòng đã ghép */
interface Props {
  prefill: ReceiptPrefill;
  onClose: () => void;
  /** Chỉ gọi khi phiếu đã lưu */
  onSaved?: () => void;
}

export function InvoiceReceiptForm({ prefill, onClose, onSaved }: Props) {
  const { can } = useCan();
  const canReadSuppliers = can('warehouse_supplier:read');
  const items = useQuery({
    queryKey: ['warehouse', 'items'],
    queryFn: getAllWarehouseItems,
    enabled: can('warehouse_item:read'),
  });
  // Tải đủ để NCC của hóa đơn chắc chắn có trong ô chọn
  const suppliers = useQuery({
    queryKey: ['warehouse', 'suppliers', 'all'],
    queryFn: () => getWarehouseSuppliers({ limit: 1000 }),
    enabled: canReadSuppliers,
  });
  // API tìm theo mã phiếu và ghi chú, ghi chú phiếu lập từ hóa đơn có ký hiệu/số
  const sameNote = useQuery({
    queryKey: ['warehouse', 'receipts', 'by-invoice', prefill.note],
    queryFn: () => getWarehouseReceipts({ receipt_type: 'import', search: prefill.note, limit: 50 }),
    enabled: can('warehouse_receipt:read'),
    gcTime: 0,
  });

  const loading = items.isLoading || suppliers.isLoading || sameNote.isLoading;
  const supplier = resolveSupplier(prefill, suppliers.data?.items);
  const duplicates = findSameInvoiceReceipts(sameNote.data?.items ?? [], prefill);
  const notices = [
    ...prefill.notices,
    ...(supplier.notice ? [supplier.notice] : []),
    ...(duplicates.length
      ? [`Đã có phiếu nhập cùng nhà cung cấp ghi hóa đơn này: ${duplicates.map((r) => r.code).join(', ')}. Kiểm tra để khỏi nhập hai lần.`]
      : []),
  ];

  return (
    <ReceiptFormModal
      isOpen
      onClose={onClose}
      onSuccess={onSaved}
      items={items.data?.items ?? []}
      suppliers={supplier.options}
      loading={loading}
      prefill={{ ...prefill, supplierId: supplier.id, notices }}
    />
  );
}
