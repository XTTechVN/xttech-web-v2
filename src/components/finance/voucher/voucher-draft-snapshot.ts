import type {
  AccountantHeaderState,
  VoucherDraftLine,
  WorkshopFormState,
} from '@/components/finance/voucher-editor';
import type { TaxInvoice, VoucherAttachment } from '@/types';

export interface VoucherDraft {
  workshopState: WorkshopFormState;
  header: AccountantHeaderState;
  lines: VoucherDraftLine[];
  linkedInvoices: TaxInvoice[];
  existingAttachments: VoucherAttachment[];
  pendingFiles: File[];
}

/** Chuỗi đại diện cho phần người dùng nhập, để biết form còn thay đổi chưa lưu hay không */
export function serializeVoucherDraft(draft: VoucherDraft): string {
  return JSON.stringify({
    workshopState: draft.workshopState,
    header: draft.header,
    // `tempId` chỉ là khóa hiển thị, không phải nội dung chứng từ
    lines: draft.lines.map((line) => ({ ...line, tempId: undefined })),
    invoiceIds: draft.linkedInvoices.map((invoice) => invoice.id),
    attachments: draft.existingAttachments.map((attachment) => attachment.fileUrl),
    pendingFiles: draft.pendingFiles.map((file) => [file.name, file.size]),
  });
}
