'use client';

import React, { useEffect, useState } from 'react';
import { BookCheck, Save } from 'lucide-react';
import { Alert } from '@/components';
import { Button, DrawerBody, DrawerFooter } from '@/components-remake';
import {
  AccountantVoucherForm,
  VoucherModeSwitcher,
  WorkshopVoucherForm,
} from '@/components/finance/voucher-editor';
import { TaxInvoiceFormDrawer } from '@/components/finance/tax-invoice';
import type { ParsedEinvoiceXml } from '@/types';
import { showSuccessToast } from '@/utils/error';
import { useVoucherForm, type UseVoucherFormParams } from './use-voucher-form';

export interface VoucherFormBodyProps extends UseVoucherFormParams {
  /** Nút "Hủy": đi qua bước hỏi lại nếu đang nhập dở */
  onCancel: () => void;
  /** Báo cho khung drawer biết form có thay đổi chưa lưu; phải là hàm ổn định */
  onDirtyChange: (dirty: boolean) => void;
}

export function VoucherFormBody({ onCancel, onDirtyChange, ...params }: VoucherFormBodyProps) {
  const form = useVoucherForm(params);
  const { header, lines, lookups, isDirty, submitting, voucherStatus, isFormDisabled, enforceMakerChecker } = form;
  const [invoiceModalState, setInvoiceModalState] = useState<{
    open: boolean;
    prefill: ParsedEinvoiceXml | null;
  }>({ open: false, prefill: null });

  // Máy chủ miễn duyệt nội bộ thì tắt cờ approve_non_invoice; còn bật nghĩa là chứng từ vẫn phải đủ chứng cứ
  const exemptWarehouseSource =
    params.initialData?.sourceType === 'warehouse_receipt' && params.initialData._can?.approve_non_invoice !== true;

  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  return (
    <>
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <VoucherModeSwitcher mode={form.mode} onChange={form.handleModeSwitch} disabled={isFormDisabled} />

          {(voucherStatus === 'posted' || voucherStatus === 'voided') && (
            <Alert variant="warning" title="Chứng từ đã khóa chỉnh sửa">
              Chứng từ đang ở trạng thái <strong>{voucherStatus === 'posted' ? 'Đã ghi sổ' : 'Đã hủy'}</strong>. Vui lòng bỏ ghi sổ ở màn hình chi tiết trước khi sửa.
            </Alert>
          )}

          {form.mode === 'workshop' ? (
            <WorkshopVoucherForm
              state={form.workshopState}
              lookups={lookups}
              existingAttachments={form.existingAttachments}
              pendingFiles={form.pendingFiles}
              onChange={form.patchWorkshop}
              onSelectTemplate={form.handleWorkshopTemplate}
              onAddFiles={form.addFiles}
              onRemovePendingFile={form.removePendingFile}
              onRemoveExistingAttachment={form.removeExistingAttachment}
              disabled={isFormDisabled}
            />
          ) : (
            <AccountantVoucherForm
              header={header}
              lines={lines}
              lookups={lookups}
              linkedInvoices={form.linkedInvoices}
              availableInvoices={form.availableInvoices}
              existingAttachments={form.existingAttachments}
              pendingFiles={form.pendingFiles}
              vatLineTotal={form.totals.vatTotal}
              grandTotal={form.totals.grandTotal}
              disabled={isFormDisabled}
              exemptWarehouseSource={exemptWarehouseSource}
              onChangeHeader={form.patchHeader}
              onChangeLines={form.setLines}
              onApplyTemplate={form.handleAccountantTemplate}
              onLinkInvoice={form.linkInvoice}
              onUnlinkInvoice={form.unlinkInvoice}
              onGenerateVatLineFromInvoice={form.handleGenerateVatLine}
              onOpenCreateInvoice={(prefill) => setInvoiceModalState({ open: true, prefill: prefill ?? null })}
              onAddFiles={form.addFiles}
              onRemovePendingFile={form.removePendingFile}
              onRemoveExistingAttachment={form.removeExistingAttachment}
            />
          )}

          {enforceMakerChecker && voucherStatus === 'draft' && (
            <div className="rounded-control border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
              Chế độ tách quyền <strong>Người lập ≠ Người ghi sổ</strong> đang bật: bạn cần <strong>Lưu nháp</strong> để kế toán khác kiểm tra và thực hiện Ghi sổ cái.
            </div>
          )}
        </div>
      </DrawerBody>

      <DrawerFooter>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={onCancel} disabled={submitting}>Hủy</Button>
          <Button variant="outline" loading={submitting} disabled={isFormDisabled} icon={<Save size={16} />} onClick={() => form.handleSave('draft')}>
            Lưu nháp
          </Button>
          <span
            className="inline-flex"
            title={
              enforceMakerChecker
                ? 'Chế độ Người lập ≠ Người ghi sổ đang bật: vui lòng Lưu nháp'
                : !form.canPostByRole
                  ? 'Bạn không có quyền Ghi sổ cái'
                  : undefined
            }
          >
            <Button loading={submitting} disabled={isFormDisabled || !form.canPostDirectly} icon={<BookCheck size={16} />} onClick={() => form.handleSave('post')}>
              Lưu &amp; Ghi sổ
            </Button>
          </span>
        </div>
      </DrawerFooter>

      <TaxInvoiceFormDrawer
        isOpen={invoiceModalState.open}
        onClose={() => setInvoiceModalState({ open: false, prefill: null })}
        prefillXml={invoiceModalState.prefill}
        defaultDirection={header.voucherType === 'cash_receipt' || header.voucherType === 'bank_receipt' ? 'output' : 'input'}
        onSuccess={(created) => {
          // Hóa đơn điều chỉnh ghi sổ ở màn đối chiếu, gắn vào chứng từ tay sẽ ghi hai lần
          if (created.adjustmentReason) {
            showSuccessToast(
              created.adjustmentReason === 'info_only'
                ? 'Đã lưu hóa đơn điều chỉnh, không cần ghi sổ.'
                : 'Đã lưu hóa đơn điều chỉnh. Vào Công nợ > Đối chiếu hóa đơn để ghi sổ.',
            );
            return;
          }
          form.linkInvoice(created);
          if (created.vatAmount > 0) form.handleGenerateVatLine(created);
        }}
      />
    </>
  );
}
