'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createIssueReturn, getWarehouseReceiptDetail } from '@/actions';
import { Textarea } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, InfoRow, TabState } from '@/components-remake';
import type { WarehouseReceipt } from '@/types';
import { showErrorToast } from '@/utils';
import { fmtDateTime, money, refreshWarehouse } from '../format';
import { IssueReturnHead, IssueReturnLine } from './issue-return-line';
import { checkReturnLines } from './return-utils';

interface Props {
  /** Phiếu xuất gốc đang nhập lại */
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

const FORM_ID = 'issue-return-form';

// Lập phiếu nhập lại kho (chờ duyệt) từ một phiếu xuất đã duyệt
export function IssueReturnDrawer({ receiptId, onClose, onCreated }: Props) {
  const [state, setState] = useState<FormState>({ receiptId, quantities: {}, reason: '', submitted: false });

  // Reset form khi mở phiếu xuất gốc khác (chỉnh state trong render, không dùng effect)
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
  const { lines, errors, total } = checkReturnLines(items, state.quantities, 'issue');
  const text = state.reason.trim();
  const reasonError = text.length < 3 || text.length > 500 ? 'Lý do nhập lại từ 3 đến 500 ký tự' : '';
  const hasLineError = Object.keys(errors).length > 0;

  const save = useMutation({
    mutationFn: () => createIssueReturn(receiptId!, { reason: text, lines }),
    onSuccess: (created) => {
      refreshWarehouse();
      toast.success('Đã lập phiếu nhập lại kho, đang chờ duyệt');
      onCreated(created.id);
    },
    onError: (e) => {
      showErrorToast(e, 'Không thể lập phiếu nhập lại kho');
      // Số còn được trả có thể vừa bị người khác thay đổi
      detail.refetch();
    },
  });

  // Đang lưu thì không cho đóng
  const close = () => {
    if (!save.isPending) onClose();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setState((s) => ({ ...s, submitted: true }));
    if (!lines.length || hasLineError || reasonError || save.isPending) return;
    save.mutate();
  };

  return (
    <Drawer isOpen={receiptId != null} onClose={close} label="Nhập lại kho từ phiếu xuất" width={920}>
      <DrawerHeader compact title="Nhập lại kho" onClose={close} />
      <DrawerBody>
        <div className="pt-4">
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
              // Enter trong ô số lượng không tự gửi form ngoài ý muốn
              onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLInputElement && e.preventDefault()}
              noValidate
            >
              <DrawerSection title="Phiếu xuất gốc">
                <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                  <InfoRow label="Số phiếu">
                    <strong className="font-semibold">{receipt?.code}</strong>
                  </InfoRow>
                  {receipt?.createdAt && <InfoRow label="Ngày lập">{fmtDateTime(receipt.createdAt)}</InfoRow>}
                  {receipt?.projectName && <InfoRow label="Dự án">{receipt.projectName}</InfoRow>}
                  {receipt?.productionOrderCode && <InfoRow label="Lệnh sản xuất">{receipt.productionOrderCode}</InfoRow>}
                </div>
              </DrawerSection>
              <DrawerSection title={`Vật tư (${items.length})`} hint="Để trống dòng không trả">
                <div className="overflow-hidden rounded-block border border-slate-200/80">
                  <IssueReturnHead />
                  <ul className="divide-y divide-slate-100">
                    {items.map((it) => (
                      <IssueReturnLine
                        key={it.id}
                        item={it}
                        value={state.quantities[it.id] ?? ''}
                        error={errors[it.id]}
                        onChange={(v) => setState((s) => ({ ...s, quantities: { ...s.quantities, [it.id]: v } }))}
                      />
                    ))}
                  </ul>
                </div>
                {state.submitted && !lines.length && (
                  <p role="alert" className="text-xs text-red-600">
                    Nhập số lượng trả cho ít nhất một dòng
                  </p>
                )}
              </DrawerSection>
              <DrawerSection>
                <Textarea
                  label="Lý do nhập lại *"
                  rows={3}
                  fullWidth
                  maxLength={500}
                  placeholder="Nhập lý do trả vật tư về kho..."
                  value={state.reason}
                  error={state.submitted ? reasonError : ''}
                  onChange={(e) => setState((s) => ({ ...s, reason: e.target.value }))}
                />
              </DrawerSection>
            </form>
          </TabState>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-col gap-2">
          <p className="flex items-baseline justify-between gap-2 text-sm text-slate-500">
            <span>Tổng giá trị nhập lại</span>
            <strong className="font-heading text-lg font-semibold tabular-nums text-slate-900">{money(total)}</strong>
          </p>
          <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
            <Button variant="outline" disabled={save.isPending} onClick={close}>
              Đóng
            </Button>
            <Button type="submit" form={FORM_ID} loading={save.isPending} disabled={!receipt || hasLineError}>
              Lưu phiếu (chờ duyệt)
            </Button>
          </div>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
