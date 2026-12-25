// hook-allow: R008 (User yêu cầu chuyển giao diện trả hàng NCC sang modal rộng, mỗi dòng vật tư 1 hàng như phiếu nhập/xuất kho)
'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createSupplierReturn, getWarehouseReceiptDetail } from '@/actions';
import { Alert, Input, Modal } from '@/components';
import { Button, TabState } from '@/components-remake';
import { returnVatNotice } from '@/config';
import type { WarehouseReceipt } from '@/types';
import { showErrorToast } from '@/utils';
import { cn } from '@/utils/cn';
import { fmtDateTime, money, refreshWarehouse } from '../format';
import { SupplierReturnLine } from '../receipts/supplier-return-line';
import { checkReturnLines } from '../receipts/return-utils';

interface Props {
  /** Phiếu nhập gốc đang trả hàng */
  receiptId: number | null;
  onClose: () => void;
  onCreated: (receiptId: number) => void;
}

interface FormState {
  receiptId: number | null;
  quantities: Record<string, string>;
  reason: string;
  submitted: boolean;
}

const FORM_ID = 'supplier-return-form';

const RETURN_COLUMNS: { label: string; width?: string; className?: string }[] = [
  { label: 'Mã VT', width: 'w-32' },
  { label: 'Tên vật tư' },
  { label: 'ĐVT', width: 'w-16' },
  { label: 'Đã nhập', width: 'w-20', className: 'text-right' },
  { label: 'Đã trả', width: 'w-20', className: 'text-right' },
  { label: 'Chờ duyệt', width: 'w-22', className: 'text-right' },
  { label: 'Còn trả được', width: 'w-26', className: 'text-right' },
  { label: 'Tồn khả dụng', width: 'w-26', className: 'text-right' },
  { label: 'Đơn giá (đ)', width: 'w-28', className: 'text-right' },
  { label: 'SL trả', width: 'w-44', className: 'text-right' },
  { label: 'Thành tiền', width: 'w-30', className: 'text-right' },
];

// Enter trong ô số lượng không tự gửi form ngoài ý muốn
const blockEnterSubmit = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
};

// Lập phiếu trả hàng từ phiếu nhập đã duyệt trong modal rộng để mỗi mặt hàng hiển thị gọn trên một dòng
export function SupplierReturnModal({ receiptId, onClose, onCreated }: Props) {
  const [state, setState] = useState<FormState>({
    receiptId,
    quantities: {},
    reason: '',
    submitted: false,
  });

  // Reset form khi mở phiếu nhập gốc khác (chỉnh state trong render theo chuẩn React, không dùng effect)
  if (receiptId !== state.receiptId) {
    setState({ receiptId, quantities: {}, reason: '', submitted: false });
  }

  // Chung khóa với drawer chi tiết phiếu
  const detail = useQuery({
    queryKey: ['warehouse', 'receipt', receiptId],
    queryFn: () => getWarehouseReceiptDetail(receiptId!),
    enabled: receiptId != null,
  });

  const receipt: WarehouseReceipt | undefined = detail.data;
  const items = receipt?.items ?? [];
  const { lines, errors, total, vat, invoice } = checkReturnLines(items, state.quantities, 'supplier');
  const text = state.reason.trim();
  const reasonError = text.length < 3 || text.length > 500 ? 'Lý do trả hàng từ 3 đến 500 ký tự' : '';
  const hasLineError = Object.keys(errors).length > 0;

  const save = useMutation({
    mutationFn: () => createSupplierReturn(receiptId!, { reason: text, lines }),
    onSuccess: (created) => {
      refreshWarehouse();
      toast.success('Đã lập phiếu trả hàng, đang chờ duyệt');
      onCreated(created.id);
    },
    onError: (e) => {
      showErrorToast(e, 'Không thể lập phiếu trả hàng');
      // Số còn được trả hoặc tồn có thể vừa bị người khác thay đổi
      detail.refetch();
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setState((s) => ({ ...s, submitted: true }));
    if (!lines.length || hasLineError || reasonError || save.isPending) return;
    save.mutate();
  };

  return (
    <Modal
      isOpen={receiptId != null}
      onClose={onClose}
      disabled={save.isPending}
      closeOnOverlayClick={false}
      title={receipt?.code ? `Trả hàng nhà cung cấp · ${receipt.code}` : 'Trả hàng nhà cung cấp'}
      size="xl"
      className="font-body md:h-[92vh] md:max-w-[min(1400px,calc(100vw-2rem))]"
      bodyClassName="flex flex-col gap-4"
      footer={
        <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-x-5 md:flex-row md:items-baseline">
            <p className="flex items-baseline justify-between gap-2 text-sm text-slate-500">
              <span>Tiền hàng trả</span>
              <strong className="font-heading text-lg font-semibold tabular-nums text-slate-900">{money(total)}</strong>
            </p>
            {vat > 0 && (
              <p className="flex items-baseline justify-between gap-2 text-sm text-slate-500">
                <span>Thuế GTGT</span>
                <strong className="font-semibold tabular-nums text-slate-900">{money(vat)}</strong>
              </p>
            )}
          </div>
          <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:justify-end">
            <Button variant="outline" disabled={save.isPending} onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" form={FORM_ID} loading={save.isPending} disabled={!receipt || hasLineError}>
              Lưu phiếu trả (chờ duyệt)
            </Button>
          </div>
        </div>
      }
    >
      <TabState
        loading={detail.isPending}
        error={detail.isError && !receipt}
        onRetry={() => detail.refetch()}
        empty={!items.length}
        emptyText="Phiếu không có mặt hàng."
      >
        <form
          id={FORM_ID}
          onSubmit={submit}
          onKeyDown={blockEnterSubmit}
          noValidate
          className="flex flex-col gap-4 outline-none lg:min-h-0 lg:flex-1"
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-block border border-slate-200/80 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-700">Phiếu nhập gốc</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">{receipt?.code ?? '–'}</p>
              {receipt?.createdAt && <p className="text-xs text-slate-500">{fmtDateTime(receipt.createdAt)}</p>}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-700">Nhà cung cấp</p>
              <p className="mt-1.5 truncate text-sm font-medium text-slate-900" title={receipt?.supplierName ?? undefined}>
                {receipt?.supplierName || '–'}
              </p>
            </div>
            <Input
              label="Lý do trả hàng *"
              fullWidth
              maxLength={500}
              placeholder="Nhập lý do trả hàng cho nhà cung cấp..."
              value={state.reason}
              error={state.submitted ? reasonError : ''}
              onChange={(e) => setState((s) => ({ ...s, reason: e.target.value }))}
            />
          </div>

          <div className="text-xs text-slate-500">
            {receipt?.hasUnsettledInvoice && (
              <p className="font-medium text-amber-700">
                Nhà cung cấp còn hóa đơn chưa đối chiếu. Nên đối chiếu trước rồi trả theo hóa đơn.
              </p>
            )}
            <p>Nhà cung cấp chỉ giảm giá, không nhận hàng về thì không lập phiếu trả.</p>
          </div>

          <section className="flex flex-col gap-2 lg:min-h-0 lg:flex-1" aria-label="Danh sách vật tư trả">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-heading text-sm font-semibold text-slate-900">Danh sách vật tư ({items.length})</h4>
              <span className="text-xs text-slate-500">Để trống dòng không trả</span>
            </div>

            <div className="lg:min-h-40 lg:flex-1 lg:overflow-auto lg:rounded-block lg:border lg:border-slate-200/80">
              <table className="block w-full lg:table lg:min-w-300 lg:table-fixed lg:border-separate lg:border-spacing-0">
                <caption className="sr-only">Danh sách vật tư có thể trả từ phiếu nhập gốc</caption>
                <thead className="hidden lg:table-header-group">
                  <tr>
                    {RETURN_COLUMNS.map((c) => (
                      <th
                        key={c.label}
                        scope="col"
                        className={cn(
                          'sticky top-0 z-10 bg-slate-50 px-2 py-2.5 text-left text-xs font-semibold text-slate-600',
                          c.width,
                          c.className,
                        )}
                      >
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="flex flex-col gap-3 lg:table-row-group">
                  {items.map((it) => (
                    <SupplierReturnLine
                      key={it.id}
                      item={it}
                      values={state.quantities}
                      errors={errors}
                      invoice={invoice}
                      onChange={(key, v) => setState((s) => ({ ...s, quantities: { ...s.quantities, [key]: v } }))}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {state.submitted && !lines.length && (
              <p role="alert" className="text-xs text-red-600">
                Nhập số lượng trả cho ít nhất một dòng
              </p>
            )}
          </section>

          {vat > 0 && <Alert variant="warning">{returnVatNotice(money(vat))}</Alert>}
        </form>
      </TabState>
    </Modal>
  );
}
