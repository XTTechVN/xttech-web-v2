// hook-allow: R008 (User yêu cầu phiếu kho dùng lại modal rộng thay cho drawer)
'use client';

import { useRef, useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { Modal } from '@/components';
import { Button } from '@/components-remake';
import type { ReceiptType, WarehouseItem, WarehouseReceiptItemCreatePayload, WarehouseSupplier } from '@/types';
import { ReceiptForm, type ReceiptFormHandle } from '../receipt-form/receipt-form';
import type { ReceiptPrefill } from '../receipt-form/receipt-rows';
import { RECEIPT_FORM_ID } from '../receipt-form/receipt.constants';
import { exportReceiptToExcel, printReceiptDocument, type ReceiptDocument } from '../utils/receipt-export';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: WarehouseItem[];
  suppliers: WarehouseSupplier[];
  initialItems?: WarehouseReceiptItemCreatePayload[];
  prefill?: ReceiptPrefill;
  /** Danh sách vật tư / NCC còn đang tải: chưa dựng form (form lấy giá trị đầu từ dữ liệu này) */
  loading?: boolean;
  onSuccess?: () => void;
}

// Modal rộng lập phiếu kho: lưu chờ duyệt, hoặc tạo và duyệt ngay. Bấm ra nền không đóng để khỏi mất phiếu đang nhập.
export default function ReceiptFormModal({ isOpen, onClose, items, suppliers, initialItems, prefill, loading, onSuccess }: Props) {
  const [pending, setPending] = useState(false);
  const [type, setType] = useState<ReceiptType>('import');
  const [wasOpen, setWasOpen] = useState(isOpen);
  const approveRef = useRef(false);
  const formRef = useRef<ReceiptFormHandle>(null);

  // Mỗi lần mở lại bắt đầu từ phiếu nhập (điều chỉnh state ngay khi render, không dùng effect)
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setType('import');
  }

  const withDraft = (action: (receipt: ReceiptDocument) => Promise<void>) => {
    const draft = formRef.current?.getDocument();
    if (draft) void action(draft);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      disabled={pending}
      closeOnOverlayClick={false}
      title={type === 'import' ? 'Lập phiếu nhập kho mới' : 'Lập phiếu xuất kho mới'}
      size="xl"
      className="font-body md:h-[92vh] md:max-w-[min(1400px,calc(100vw-2rem))]"
      bodyClassName="flex flex-col gap-4"
      footer={
        <div className="grid w-full grid-cols-[repeat(2,minmax(0,1fr))] gap-2 md:flex md:justify-end">
          <Button
            variant="outline"
            icon={<FileSpreadsheet size={16} />}
            disabled={pending || loading}
            onClick={() => withDraft(exportReceiptToExcel)}
          >
            Xuất Excel
          </Button>
          <Button
            variant="outline"
            icon={<Printer size={16} />}
            className="md:mr-auto"
            disabled={pending || loading}
            onClick={() => withDraft(printReceiptDocument)}
          >
            In phiếu
          </Button>
          <Button variant="outline" disabled={pending} onClick={onClose}>
            Đóng
          </Button>
          <Button
            variant="outline"
            type="submit"
            form={RECEIPT_FORM_ID}
            disabled={pending || loading}
            onClick={() => {
              approveRef.current = true;
            }}
          >
            Tạo & duyệt ngay
          </Button>
          <Button
            type="submit"
            form={RECEIPT_FORM_ID}
            className="col-span-2"
            loading={pending}
            disabled={loading}
            onClick={() => {
              approveRef.current = false;
            }}
          >
            Lưu phiếu (chưa duyệt)
          </Button>
        </div>
      }
    >
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">Đang tải dữ liệu kho...</p>
      ) : (
        <ReceiptForm
          ref={formRef}
          type={type}
          onTypeChange={setType}
          items={items}
          suppliers={suppliers}
          initialItems={initialItems}
          prefill={prefill}
          approveRef={approveRef}
          onSaved={onSuccess}
          onDone={onClose}
          onPendingChange={setPending}
        />
      )}
    </Modal>
  );
}
