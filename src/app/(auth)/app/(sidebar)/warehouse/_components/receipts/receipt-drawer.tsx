'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { approveWarehouseReceipt, getWarehouseReceiptDetail } from '@/actions';
import { Drawer, DrawerBody, DrawerHeader, DrawerSection, IconAction, InfoRow, TabState, Tag } from '@/components-remake';
import { RECEIPT_REASON_MAP } from '@/config';
import type { WarehouseReceipt } from '@/types';
import { showErrorToast } from '@/utils';
import { exportReceiptToExcel, printReceiptDocument } from '../../_utils';
import { RECEIPT_STATUS, RETURN_STATUS, fmtDateTime, money, refreshWarehouse } from '../format';
import { ReceiptFooter } from './receipt-footer';
import { ReceiptItems } from './receipt-items';
import { ReceiptRelations } from './receipt-relations';

interface Props {
  receiptId: number | null;
  /** Dữ liệu có sẵn từ danh sách để hiện ngay trong lúc tải chi tiết */
  initial?: WarehouseReceipt | null;
  /** Chỉ xem: ẩn toàn bộ nút duyệt / hủy / trả hàng */
  readOnly?: boolean;
  onClose: () => void;
  onCancel?: (r: WarehouseReceipt) => void;
  onReturn?: (r: WarehouseReceipt) => void;
  /** Chuyển sang phiếu gốc hoặc phiếu liên quan */
  onOpenReceipt?: (receiptId: number) => void;
}

// Xem một phiếu kho kèm danh sách vật tư; duyệt, hủy hoặc trả hàng theo quyền trên phiếu
export function ReceiptDrawer({ receiptId, initial, readOnly, onClose, onCancel, onReturn, onOpenReceipt }: Props) {
  const detail = useQuery({
    queryKey: ['warehouse', 'receipt', receiptId],
    queryFn: () => getWarehouseReceiptDetail(receiptId!),
    enabled: receiptId != null,
  });
  const r = detail.data ?? initial;

  const approve = useMutation({
    mutationFn: (id: number) => approveWarehouseReceipt(id),
    onSuccess: () => {
      refreshWarehouse();
      toast.success('Đã duyệt phiếu, tồn kho đã cập nhật');
      onClose();
    },
    onError: (e) => showErrorToast(e, 'Không thể duyệt phiếu kho'),
  });

  const returnStatus = r?.returnStatus ? RETURN_STATUS[r.returnStatus] : undefined;
  const canApprove = r?.status === 'draft' && r._can?.approve;
  const canCancel = !!onCancel && r?.status === 'draft' && r._can?.cancel;
  const canReturn = !!onReturn && r?._can?.return;

  return (
    <Drawer isOpen={receiptId != null} onClose={onClose} label="Chi tiết phiếu kho" width={560}>
      {!r ? (
        <>
          <DrawerHeader compact title="Phiếu kho" onClose={onClose} />
          <DrawerBody>
            <div className="pt-4">
              <TabState loading={!detail.isError} error={detail.isError} onRetry={() => detail.refetch()} empty={false} emptyText="">
                {null}
              </TabState>
            </div>
          </DrawerBody>
        </>
      ) : (
        <>
          <DrawerHeader
            compact
            title="Phiếu kho"
            onClose={onClose}
            actions={
              <>
                <IconAction label="Xuất Excel" onClick={() => exportReceiptToExcel(r)}>
                  <FileSpreadsheet size={16} />
                </IconAction>
                <IconAction label="In phiếu" onClick={() => printReceiptDocument(r)}>
                  <Printer size={16} />
                </IconAction>
              </>
            }
          />
          {/* key theo phiếu để chuyển sang phiếu liên quan thì cuộn lại từ đầu */}
          <DrawerBody key={r.id}>
            <div className="pt-4">
              <h3 className="text-base font-semibold text-slate-900">{r.code}</h3>
              <p className="mb-4 mt-2 flex flex-wrap items-center gap-1.5">
                {r.receiptType === 'import' ? <Tag tone="green">Nhập kho</Tag> : <Tag tone="amber">Xuất kho</Tag>}
                <Tag tone={RECEIPT_STATUS[r.status]?.tone}>{RECEIPT_STATUS[r.status]?.label ?? r.status}</Tag>
                {returnStatus && <Tag tone={returnStatus.tone}>{returnStatus.label}</Tag>}
              </p>
              <DrawerSection title="Thông tin">
                <InfoRow label="Lý do">{RECEIPT_REASON_MAP[r.receiptReason] ?? r.receiptReason}</InfoRow>
                {r.supplierName && <InfoRow label="Nhà cung cấp">{r.supplierName}</InfoRow>}
                {r.projectName && <InfoRow label="Dự án">{r.projectName}</InfoRow>}
                {r.customerName && <InfoRow label="Khách hàng">{r.customerName}</InfoRow>}
                {r.productionOrderCode && <InfoRow label="Lệnh sản xuất">{r.productionOrderCode}</InfoRow>}
                <InfoRow label="Tổng giá trị">
                  <strong className="font-semibold">{money(r.totalAmount)}</strong>
                </InfoRow>
                <InfoRow label="Ngày lập">{fmtDateTime(r.createdAt)}</InfoRow>
                {r.approvedAt && <InfoRow label="Ngày duyệt">{fmtDateTime(r.approvedAt)}</InfoRow>}
                {r.note && <InfoRow label="Ghi chú">{r.note}</InfoRow>}
              </DrawerSection>
              <ReceiptRelations receipt={r} onOpen={onOpenReceipt} />
              <ReceiptItems items={r.items ?? []} loading={detail.isLoading} error={detail.isError} onRetry={() => detail.refetch()} />
            </div>
          </DrawerBody>
          {!readOnly && (
            <ReceiptFooter
              status={r.status}
              approving={approve.isPending}
              onApprove={canApprove ? () => approve.mutate(r.id) : undefined}
              onCancel={canCancel ? () => onCancel?.(r) : undefined}
              onReturn={canReturn ? () => onReturn?.(r) : undefined}
            />
          )}
        </>
      )}
    </Drawer>
  );
}
