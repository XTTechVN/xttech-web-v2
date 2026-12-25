'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createWarehouseReceipt } from '@/actions';
import { Input } from '@/components';
import { DateTimeField, Select } from '@/components-remake';
import { getReceiptReasonOptions } from '@/config';
import type { ReceiptReason, ReceiptType, WarehouseItem, WarehouseReceiptItemCreatePayload, WarehouseSupplier } from '@/types';
import { showErrorToast } from '@/utils';
import { SupplierFormDrawer } from '../supplier-form';
import { refreshWarehouse } from '../utils/format';
import type { ReceiptDocument } from '../utils/receipt-export';
import { toBackendUnit } from '../utils/unit-mapping';
import { useCan, useLocalToday } from '@/hooks';
import { ReceiptLines } from './receipt-lines';
import { ReceiptPrefillNotice } from './receipt-prefill-notice';
import { ReceiptQuickAdd, type QuickAddTarget } from './receipt-quick-add';
import { ReceiptRecipientField } from './receipt-recipient-field';
import { kgInputFields, missingKgPrice, needsLibraryColor, rowTotal, toExportRows, toInitialRows, toReturnRows, withCostPrice, withKgPrice, PER_UNIT, type FormRow, type ReceiptPrefill } from './receipt-rows';
import { ReceiptSupplierField } from './receipt-supplier-field';
import { PROJECT_REASONS, RECEIPT_FORM_ID, RECEIPT_REASONS, RECEIPT_TYPE_OPTIONS, SUPPLIER_REASONS } from './receipt.constants';
import { useReceiptProject } from './use-receipt-project';

export interface ReceiptFormHandle {
  /** Phiếu theo đúng những gì đang nhập, để in / xuất Excel trước khi lưu */
  getDocument: () => ReceiptDocument;
}

interface Props {
  ref?: React.Ref<ReceiptFormHandle>;
  /** Loại phiếu do modal giữ để đổi tiêu đề theo */
  type: ReceiptType;
  onTypeChange: (type: ReceiptType) => void;
  items: WarehouseItem[];
  suppliers: WarehouseSupplier[];
  /** Dòng có sẵn (ví dụ mua bù từ kiểm tra thiếu hụt) */
  initialItems?: WarehouseReceiptItemCreatePayload[];
  /** NCC, ghi chú và dòng điền sẵn; có thì thay cho `initialItems` */
  prefill?: ReceiptPrefill;
  /** Nút "Tạo & duyệt ngay" đặt cờ này trước khi gửi form */
  approveRef: React.RefObject<boolean>;
  /** Gọi sau khi lập phiếu thành công, trước khi đóng (ví dụ làm mới dữ liệu ở trang gọi) */
  onSaved?: () => void;
  onDone: () => void;
  onPendingChange: (pending: boolean) => void;
}

// Enter trong ô nhập sẽ kích nút submit đầu tiên (tạo và duyệt ngay), nên chỉ cho gửi phiếu bằng cách bấm nút
const blockEnterSubmit = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter' && (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault();
};

// Lập phiếu nhập hoặc xuất kho; mua hàng và trả hàng bắt buộc chọn nhà cung cấp
export function ReceiptForm({ ref, type, onTypeChange, items, suppliers, initialItems, prefill, approveRef, onSaved, onDone, onPendingChange }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [reason, setReason] = useState<ReceiptReason>('purchase');
  const [supplierId, setSupplierId] = useState(() =>
    prefill?.supplierId
      ? String(prefill.supplierId)
      : initialItems?.some((i) => i.itemType === 'profile' || /^(XF|ALU)/.test(i.itemCode))
      ? String(suppliers.find((s) => s.supplierType === 'aluminum')?.id ?? '')
      : '',
  );
  const [note, setNote] = useState(prefill?.note ?? '');
  const [recipient, setRecipient] = useState('');
  // null = chưa sửa: theo hôm nay, kể cả khi form mở qua nửa đêm
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const today = useLocalToday();
  const receivedDate = pickedDate ?? today;
  const [addingSupplier, setAddingSupplier] = useState(false);
  const [rows, setRows] = useState<FormRow[]>(() => prefill?.rows ?? toInitialRows(initialItems, items));
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Đưa tiêu điểm vào phiếu khi modal mở, tránh còn nằm ở nút phía sau
  useEffect(() => {
    formRef.current?.focus({ preventScroll: true });
  }, []);

  const { can } = useCan();
  const [quickAdd, setQuickAdd] = useState<QuickAddTarget | null>(null);
  const touch = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: '' } : e));

  const returnMode = reason === 'supplier_return';
  const needsSupplier = SUPPLIER_REASONS.includes(reason);
  // Nhập điều chỉnh (ví dụ sửa phiếu trả lập nhầm) được chọn nhà cung cấp nhưng không bắt buộc
  const optionalSupplier = type === 'import' && reason === 'adjustment';
  const showSupplier = needsSupplier || optionalSupplier;
  const project = useReceiptProject(PROJECT_REASONS.includes(reason));
  const takesRecipient = type === 'export' && !returnMode;
  // Phiếu gắn dự án thì khách hàng theo dự án, tên gõ tay không dùng
  const typedName = takesRecipient && !project.projectId ? recipient.trim() : '';
  const party = project.party ?? (typedName ? { customerName: typedName, projectName: '' } : undefined);

  const changeType = (t: ReceiptType) => {
    onTypeChange(t);
    if (!RECEIPT_REASONS[t].includes(reason)) setReason(RECEIPT_REASONS[t][0]);
    if (t === 'export') setRows(toExportRows);
    touch('rows');
  };

  const changeReason = (next: ReceiptReason) => {
    setReason(next);
    // Không mang nhà cung cấp tự chọn sẵn của phiếu mua sang phiếu điều chỉnh
    if (next === 'adjustment') setSupplierId('');
    if (next === 'supplier_return') setRows((r) => toReturnRows(r, items));
    setErrors({});
  };

  const valid = rows.filter((r) => r.itemCode.trim() && r.itemName.trim());

  useImperativeHandle(ref, () => ({
    getDocument: () => {
      // Trả hàng NCC: đơn giá là giá vốn, giống phần đang hiện trên màn hình
      const lines = returnMode ? withCostPrice(valid, items) : valid;
      return {
        receiptType: type,
        receiptReason: reason,
        projectName: project.party?.projectName,
        supplierName: showSupplier ? suppliers.find((s) => String(s.id) === supplierId)?.name : undefined,
        sourceReceiptCode: null,
        note: note.trim(),
        totalAmount: lines.reduce((sum, r) => sum + rowTotal(r), 0),
        items: lines.map((r) => ({
          itemCode: r.itemCode.trim(),
          itemName: r.itemName.trim(),
          unit: toBackendUnit(r.unit),
          quantity: Number(r.quantity) || 0,
          unitPrice: Number(r.unitPrice) || 0,
          totalPrice: rowTotal(r),
          note: r.note?.trim(),
          ...kgInputFields(r),
        })),
      };
    },
  }));

  const save = useMutation({
    mutationFn: (approve: boolean) =>
      createWarehouseReceipt({
        receiptType: type,
        receiptReason: reason,
        supplierId: showSupplier && supplierId ? Number(supplierId) : undefined,
        projectId: project.projectId,
        customerName: typedName || undefined,
        note: note.trim() || undefined,
        receivedDate: type === 'import' ? receivedDate : undefined,
        approveImmediately: approve,
        items: valid.map((r) => ({
          itemId: r.itemId,
          itemCode: r.itemCode.trim(),
          itemName: r.itemName.trim(),
          itemType: r.itemType,
          profileBarId: r.profileBarId,
          unit: toBackendUnit(r.unit),
          colorId: r.colorId || undefined,
          colorName: r.colorName?.trim() || undefined,
          quantity: Number(r.quantity) || 1,
          // Trả hàng NCC: máy chủ tự ghi giá vốn
          unitPrice: returnMode ? undefined : Number(r.unitPrice) || 0,
          note: r.note?.trim() || undefined,
          ...(type === 'import' ? kgInputFields(r) : {}),
        })),
      }),
    onSuccess: (receipt, approve) => {
      refreshWarehouse();
      // "Tạo & duyệt ngay" đóng form luôn nên báo vật tư chưa có giá vốn bằng toast
      if (receipt.zeroCostWarnings?.length) toast(receipt.zeroCostWarnings.join('\n'), { duration: 8000 });
      const what = type === 'import' ? 'nhập' : 'xuất';
      toast.success(approve ? `Đã lập và duyệt phiếu ${what} kho, tồn kho đã cập nhật` : `Đã lập phiếu ${what} kho, đang chờ duyệt`);
      onSaved?.();
      onDone();
    },
    onError: (e) => {
      // "Tạo & duyệt ngay" có thể đã lưu phiếu nháp dù duyệt lỗi
      refreshWarehouse();
      showErrorToast(e, 'Không thể lập phiếu kho');
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next: Record<string, string> = {};
    if (needsSupplier && !supplierId) next.supplier = 'Vui lòng chọn nhà cung cấp';
    if (type === 'import' && (!receivedDate || receivedDate > today)) next.receivedDate = 'Nhập ngày nhận hàng, không sau hôm nay';
    if (valid.length === 0) next.rows = 'Cần ít nhất một dòng có mã và tên vật tư';
    else if (valid.some((r) => !(Number(r.quantity) > 0))) next.rows = 'Số lượng mỗi dòng phải lớn hơn 0';
    else if (returnMode && valid.some((r) => !items.some((i) => i.id === r.itemId && i.costPrice > 0)))
      next.rows = 'Có vật tư chưa có giá vốn nên chưa trả được';
    else if (type === 'import' && !returnMode && valid.some(missingKgPrice))
      next.rows = `Chưa nhập đơn giá theo kg ở dòng ${rows.flatMap((r, i) => (missingKgPrice(r) ? [i + 1] : [])).join(', ')}`;
    else if (valid.some(needsLibraryColor))
      next.rows = `Chọn màu cho nhôm lấy từ thư viện ở dòng ${rows.flatMap((r, i) => (needsLibraryColor(r) ? [i + 1] : [])).join(', ')}`;
    setErrors(next);
    if (Object.keys(next).length) return;
    onPendingChange(true);
    save.mutate(approveRef.current, { onSettled: () => onPendingChange(false) });
  };

  const noteField = (
    <Input
      label="Ghi chú"
      placeholder={type === 'export' ? 'Ghi rõ lệnh sản xuất hoặc lý do xuất' : 'Ví dụ: Số hóa đơn, ngày giao'}
      fullWidth
      value={note}
      onChange={(e) => setNote(e.target.value)}
    />
  );

  return (
    <>
      <form
        ref={formRef}
        id={RECEIPT_FORM_ID}
        tabIndex={-1}
        onSubmit={submit}
        onKeyDown={blockEnterSubmit}
        noValidate
        className="flex flex-col gap-4 outline-none lg:min-h-0 lg:flex-1"
      >
        {prefill && <ReceiptPrefillNotice prefill={prefill} total={rows.reduce((sum, r) => sum + rowTotal(r), 0)} />}
        {/* Cột thứ 3 rộng hơn để tên nhà cung cấp dài không bị cắt */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 rounded-block border border-slate-200/80 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)]">
          <Select label="Loại phiếu kho *" value={type} options={RECEIPT_TYPE_OPTIONS} onChange={(v) => changeType(v as ReceiptType)} />
          <Select
            label={type === 'import' ? 'Lý do nhập kho *' : 'Lý do xuất kho *'}
            value={reason}
            options={getReceiptReasonOptions(type)}
            onChange={(v) => changeReason(v as ReceiptReason)}
          />
          {showSupplier ? (
            <ReceiptSupplierField
              value={supplierId}
              suppliers={suppliers}
              error={errors.supplier}
              optional={optionalSupplier}
              onChange={(v) => {
                setSupplierId(v);
                touch('supplier');
              }}
              onAdd={() => setAddingSupplier(true)}
            />
          ) : takesRecipient ? (
            <ReceiptRecipientField project={project} value={recipient} onChange={setRecipient} />
          ) : null}
          {type === 'import' && (
            <DateTimeField
              label="Ngày nhận hàng thực tế"
              value={receivedDate}
              max={today}
              error={errors.receivedDate}
              onChange={(v) => {
                setPickedDate(v);
                touch('receivedDate');
              }}
            />
          )}
          {/* Ghi chú lấp phần còn lại của hàng lưới */}
          <div className={type === 'import' && showSupplier ? 'md:col-span-2' : 'md:col-span-3'}>{noteField}</div>
        </div>

        <ReceiptLines
          rows={rows}
          items={items}
          receiptType={type}
          returnMode={returnMode}
          party={party}
          errors={errors.rows}
          onAddNew={type === 'import' && !returnMode && can('catalog:create') ? (rowId, kind) => setQuickAdd({ rowId, kind }) : undefined}
          onChange={(r) => {
            setRows(r);
            touch('rows');
          }}
        />
      </form>

      {/* Thêm nhanh thanh profile / phụ kiện: cũng ngoài <form>; lưu xong điền mục mới vào đúng dòng */}
      <ReceiptQuickAdd
        target={quickAdd}
        items={items}
        onClose={() => setQuickAdd(null)}
        onFilled={(rowId, library, patch) => {
          setRows((list) =>
            list.map((x) => {
              if (x.id !== rowId) return x;
              const next = { ...x, ...PER_UNIT, ...patch };
              return withKgPrice(next, library.kgSpec(next));
            }),
          );
          touch('rows');
        }}
      />

      {/* Đặt ngoài <form> để phím và sự kiện gửi của form nhà cung cấp không dính vào phiếu */}
      <SupplierFormDrawer
        isOpen={addingSupplier}
        onClose={() => setAddingSupplier(false)}
        onCreated={(s) => {
          setSupplierId(String(s.id));
          touch('supplier');
        }}
      />
    </>
  );
}
