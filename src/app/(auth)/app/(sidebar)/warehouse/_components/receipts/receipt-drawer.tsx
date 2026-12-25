'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { FileSpreadsheet, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { approveWarehouseReceipt, getWarehouseReceiptDetail } from '@/actions';
import { Drawer, DrawerBody, DrawerHeader, DrawerSection, IconAction, InfoRow, TabState, Tag } from '@/components-remake';
import { Alert } from '@/components';
import { RECEIPT_REASON_MAP, returnVatNotice } from '@/config';
import type { WarehouseReceipt } from '@/types';
import { showErrorToast } from '@/utils';
import { exportReceiptToExcel, printReceiptDocument } from '@/components/warehouse/utils/receipt-export';
import { ZeroCostNotice } from '@/components/warehouse/zero-cost-notice';
import { RECEIPT_STATUS, fmtDateTime, getReturnStatusTag, money, refreshWarehouse } from '../format';
import { ApproveReturnConfirm } from './approve-return-confirm';
import { ReceiptFooter } from './receipt-footer';
import { ReceiptItems } from './receipt-items';
import type { ProfilePriceSuggestState } from './profile-price-suggest';
import { ReceiptRelations } from './receipt-relations';

interface Props {
  receiptId: number | null;
  /** Dữ liệu có sẵn từ danh sách để hiện ngay trong lúc tải chi tiết */
  initial?: WarehouseReceipt | null;
  /** Chỉ xem: ẩn toàn bộ nút duyệt / hủy / trả hàng / nhập lại kho */
  readOnly?: boolean;
  onClose: () => void;
  onCancel?: (r: WarehouseReceipt) => void;
  onReturn?: (r: WarehouseReceipt) => void;
  /** Chuyển sang phiếu gốc hoặc phiếu liên quan */
  onOpenReceipt?: (receiptId: number) => void;
  /** Duyệt xong mà có màu giá nhập cao hơn danh mục: trang cha mở drawer gợi ý (sống sau khi drawer phiếu đóng) */
  onProfilePriceSuggest?: (state: ProfilePriceSuggestState) => void;
}

// Xem một phiếu kho kèm danh sách vật tư; duyệt, hủy, trả hàng hoặc nhập lại kho theo quyền trên phiếu
export function ReceiptDrawer({ receiptId, initial, readOnly, onClose, onCancel, onReturn, onOpenReceipt, onProfilePriceSuggest }: Props) {
  const detail = useQuery({
    queryKey: ['warehouse', 'receipt', receiptId],
    queryFn: () => getWarehouseReceiptDetail(receiptId!),
    enabled: receiptId != null,
  });
  const r = detail.data ?? initial;

  const queryClient = useQueryClient();
  const approve = useMutation({
    mutationFn: (id: number) => approveWarehouseReceipt(id),
    onSuccess: (approved) => {
      refreshWarehouse();
      toast.success('Đã duyệt phiếu, tồn kho đã cập nhật');
      const updates = approved.catalogPriceUpdates ?? [];
      if (updates.length > 0) {
        const codes = updates.slice(0, 3).map((u) => u.code).join(', ');
        const more = updates.length > 3 ? ` và ${updates.length - 3} mã khác` : '';
        toast.success(`Đã cập nhật giá danh mục cho ${updates.length} phụ kiện (${codes}${more})`);
        void queryClient.invalidateQueries({ queryKey: ['accessories'] });
        void queryClient.invalidateQueries({ queryKey: ['accessory-price-history'] });
      }
      const suggestions = approved.profilePriceSuggestions ?? [];
      if (suggestions.length > 0) onProfilePriceSuggest?.({ receiptId: approved.id, suggestions });
      // Còn vật tư chưa có giá vốn thì giữ drawer mở để đọc cảnh báo
      if (!approved.zeroCostWarnings?.length) onClose();
    },
    onSettled: () => setConfirming(false),
    onError: (e) => showErrorToast(e, 'Không thể duyệt phiếu kho'),
  });

  const returnStatus = r ? getReturnStatusTag(r) : undefined;
  // Chờ tải chi tiết mới cho duyệt: cần các dòng để biết phiếu trả có gắn hóa đơn không
  const canApprove = !!detail.data && r?.status === 'draft' && r._can?.approve;
  const invoicedLines = r?.receiptReason === 'supplier_return' ? (r.items ?? []).filter((it) => it.originalInvoiceNumber) : [];
  const [confirming, setConfirming] = useState(false);
  const canCancel = !!onCancel && r?.status === 'draft' && r._can?.cancel;
  const canReturn = !!onReturn && r?._can?.return;
  // Ngày nhận hàng chỉ đáng chú ý khi khác ngày duyệt (ngày ghi kho)
  const receivedDate = r?.receivedDate && !(r.approvedAt && dayjs(r.approvedAt).isSame(r.receivedDate, 'day')) ? r.receivedDate : null;

  return (
    <Drawer isOpen={receiptId != null} onClose={onClose} label="Chi tiết phiếu kho" width={920}>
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
              <ZeroCostNotice warnings={r.zeroCostWarnings} className="mb-4" />
              <DrawerSection title="Thông tin">
                <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                  <InfoRow label="Lý do">{RECEIPT_REASON_MAP[r.receiptReason] ?? r.receiptReason}</InfoRow>
                  {r.supplierName && <InfoRow label="Nhà cung cấp">{r.supplierName}</InfoRow>}
                  {r.projectName && <InfoRow label="Dự án">{r.projectName}</InfoRow>}
                  {r.customerName && <InfoRow label="Khách hàng">{r.customerName}</InfoRow>}
                  {r.productionOrderCode && <InfoRow label="Lệnh sản xuất">{r.productionOrderCode}</InfoRow>}
                  <InfoRow label="Tổng giá trị">
                    <strong className="font-semibold tabular-nums">{money(r.totalAmount)}</strong>
                  </InfoRow>
                  {r.returnVatAmount > 0 && (
                    <InfoRow label="Thuế GTGT hàng trả">
                      <span className="tabular-nums">{money(r.returnVatAmount)}</span>
                    </InfoRow>
                  )}
                  <InfoRow label="Ngày lập">{fmtDateTime(r.createdAt)}</InfoRow>
                  {r.approvedAt && <InfoRow label="Ngày duyệt">{fmtDateTime(r.approvedAt)}</InfoRow>}
                  {receivedDate && <InfoRow label="Ngày nhận hàng">{dayjs(receivedDate).format('DD/MM/YYYY')}</InfoRow>}
                  {r.note && (
                    <InfoRow label="Ghi chú" className="md:col-span-2">
                      {r.note}
                    </InfoRow>
                  )}
                </div>
              </DrawerSection>
              {r.returnVatAmount > 0 && r.status !== 'cancelled' && (
                <Alert variant="warning" className="mb-4">
                  {returnVatNotice(money(r.returnVatAmount))}
                </Alert>
              )}
              <ReceiptRelations receipt={r} onOpen={onOpenReceipt} />
              <ReceiptItems
                receiptType={r.receiptType}
                items={r.items ?? []}
                loading={detail.isLoading}
                error={detail.isError}
                onRetry={() => detail.refetch()}
              />
            </div>
          </DrawerBody>
          {!readOnly && (
            <ReceiptFooter
              status={r.status}
              approving={approve.isPending}
              onApprove={canApprove ? () => (invoicedLines.length ? setConfirming(true) : approve.mutate(r.id)) : undefined}
              onCancel={canCancel ? () => onCancel?.(r) : undefined}
              onReturn={canReturn ? () => onReturn?.(r) : undefined}
              returnLabel={r.receiptType === 'export' ? 'Nhập lại kho' : 'Trả hàng'}
            />
          )}
        </>
      )}
      <ApproveReturnConfirm
        isOpen={confirming}
        lines={invoicedLines}
        pending={approve.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => r && approve.mutate(r.id)}
      />
    </Drawer>
  );
}
