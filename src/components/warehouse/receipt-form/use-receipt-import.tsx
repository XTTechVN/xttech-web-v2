'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getReceiptCatalog } from '@/actions';
import { ConfirmDelete } from '@/components-remake';
import { useCan } from '@/hooks';
import type { ReceiptType, WarehouseItem, WarehouseReceiptItemCreatePayload } from '@/types';
import { parseReceiptExcelFile, type InvalidReceiptRow } from '../utils/excel-template';
import { toDisplayUnit } from '../utils/unit-mapping';
import { buildReceiptLibrary, type ReceiptLibrary } from './library-rows';
import { ReceiptImportErrors } from './receipt-import-errors';
import { createNewItems, loadCatalogMeta, planNewItems, type NewItemsPlan } from './receipt-new-items';
import { newRow, toReturnRows, type FormRow } from './receipt-rows';
import { RECEIPT_CATALOG_KEY } from './use-receipt-catalog';

interface Options {
  receiptType: ReceiptType;
  /** Trả hàng NCC: chỉ nhận dòng khớp vật tư trong kho */
  returnMode?: boolean;
  items: WarehouseItem[];
  library?: ReceiptLibrary;
  onChange: (rows: FormRow[]) => void;
}

interface PendingCreate {
  plan: NewItemsPlan;
  /** Nạp các dòng vào phiếu với thư viện đã làm mới */
  apply: (library: ReceiptLibrary | undefined) => void;
}

const MAX_LISTED = 6;
const listCodes = (codes: string[]) => codes.slice(0, MAX_LISTED).join(', ') + (codes.length > MAX_LISTED ? ` và ${codes.length - MAX_LISTED} mã khác` : '');

// Nhập dòng vật tư từ file Excel. Phiếu nhập: dòng khớp thư viện được gắn vào thư viện như khi chọn trên web; thanh profile / phụ kiện
// khai ở hai tab khai mới (và có dùng ở sheet phiếu) được thêm vào thư viện danh mục sau khi người dùng xác nhận.
export function useReceiptImport({ receiptType, returnMode, items, library, onChange }: Options) {
  const queryClient = useQueryClient();
  const { can } = useCan();
  const [pending, setPending] = useState<PendingCreate | null>(null);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState<InvalidReceiptRow[]>([]);

  const applyRows = (accepted: WarehouseReceiptItemCreatePayload[], lib: ReceiptLibrary | undefined) => {
    let linked = 0;
    const loaded = accepted.map((p) => {
      const fromLibrary = !p.itemId && lib ? lib.byCode(p.itemCode, p.colorName) : null;
      if (fromLibrary) linked += 1;
      const fileName = p.itemName && p.itemName !== 'Vật tư mới' ? p.itemName : undefined;
      return newRow(
        fromLibrary
          ? {
              ...fromLibrary,
              itemName: fileName ?? fromLibrary.itemName,
              unit: p.unit ? toDisplayUnit(p.unit) : fromLibrary.unit,
              quantity: p.quantity,
              unitPrice: p.unitPrice && p.unitPrice > 0 ? p.unitPrice : (fromLibrary.unitPrice ?? 0),
              note: p.note,
            }
          : {
              itemId: p.itemId,
              itemCode: p.itemCode,
              itemName: p.itemName,
              itemType: p.itemType,
              profileBarId: p.profileBarId,
              colorId: p.colorId,
              colorName: p.colorName || '',
              unit: toDisplayUnit(p.unit),
              quantity: p.quantity,
              unitPrice: p.unitPrice ?? 0,
              note: p.note,
              manual: !p.itemId,
            },
      );
    });
    onChange(returnMode ? toReturnRows(loaded, items) : loaded);
    toast.success(`Đã nạp ${accepted.length} mặt hàng từ file${linked > 0 ? ` (${linked} dòng lấy từ thư viện)` : ''}`);
  };

  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setInvalid([]);
    try {
      const { items: parsed, invalidRows, newProfiles, newAccessories, unmatchedCodes, overStockItems } = await parseReceiptExcelFile(file, items);
      // Còn dòng sai số lượng thì không nạp gì, để phiếu không thiếu hàng hay mang số tự điền
      if (invalidRows.length > 0) {
        setInvalid(invalidRows);
        return;
      }
      if (parsed.length === 0) {
        toast.error('File không có dữ liệu hợp lệ. Hãy tải file mẫu để kiểm tra.');
        return;
      }
      if (receiptType === 'export') {
        if (unmatchedCodes.length > 0)
          toast.error(`Có ${unmatchedCodes.length} mã vật tư chưa có trong kho (${unmatchedCodes.slice(0, 5).join(', ')})`);
        if (overStockItems.length > 0) {
          const text = overStockItems
            .slice(0, 3)
            .map((it) => `${it.itemCode} (cần ${it.requested}, khả dụng ${it.available} ${it.unit})`)
            .join('; ');
          toast.error(`Vượt tồn khả dụng: ${text}`);
        }
      }
      const accepted = returnMode ? parsed.filter((p) => p.itemId) : parsed;
      if (accepted.length === 0) {
        toast.error('Không có dòng nào khớp vật tư trong kho.');
        return;
      }
      if (accepted.length < parsed.length) toast.error(`Đã bỏ ${parsed.length - accepted.length} dòng không khớp vật tư trong kho`);

      const lib = receiptType === 'import' ? library : undefined;
      const declared = newProfiles.length + newAccessories.length;
      if (receiptType !== 'import' || declared === 0) {
        applyRows(accepted, lib);
        return;
      }
      if (!can('catalog:create')) {
        toast.error('Bạn chưa được phép thêm vào thư viện danh mục nên các tab khai thanh profile / phụ kiện mới bị bỏ qua.');
        applyRows(accepted, lib);
        return;
      }
      const meta = await loadCatalogMeta(queryClient);
      const plan = planNewItems({
        profiles: newProfiles,
        accessories: newAccessories,
        usedCodes: new Set(accepted.filter((p) => !p.itemId).map((p) => p.itemCode.toUpperCase())),
        meta,
        isInLibrary: (code) => !!lib?.byCode(code),
      });
      if (plan.problems.length > 0) toast.error(`Bỏ qua ${plan.problems.length} dòng khai mới:\n${plan.problems.slice(0, 3).join('\n')}`, { duration: 8000 });
      if (plan.unused > 0) toast(`${plan.unused} mục khai ở tab khai mới chưa được dùng ở sheet phiếu nên không thêm vào thư viện.`);
      if (plan.profiles.length + plan.accessories.length === 0) {
        applyRows(accepted, lib);
        return;
      }
      setPending({ plan, apply: (fresh) => applyRows(accepted, fresh) });
    } catch {
      toast.error('Không đọc được file. Hãy dùng đúng biểu mẫu Excel (.xlsx).');
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const result = await createNewItems(pending.plan, queryClient);
      if (result.failed.length > 0) toast.error(`Không tạo được ${result.failed.length} mục:\n${result.failed.slice(0, 3).join('\n')}`, { duration: 8000 });
      if (result.created > 0) toast.success(`Đã thêm ${result.created} mục vào thư viện danh mục`);
      // Làm mới thư viện của phiếu để các dòng vừa tạo khớp được như mục thư viện bình thường
      const fresh = await queryClient.fetchQuery({ queryKey: RECEIPT_CATALOG_KEY, queryFn: getReceiptCatalog, staleTime: 0 });
      queryClient.setQueryData(RECEIPT_CATALOG_KEY, fresh);
      pending.apply(buildReceiptLibrary(fresh, items));
    } catch {
      toast.error('Không thêm được vào thư viện danh mục. Hãy thử lại.');
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const profiles = pending?.plan.profiles ?? [];
  const accessories = pending?.plan.accessories ?? [];
  const dialog = (
    <ConfirmDelete
      isOpen={!!pending}
      title="Thêm vào thư viện danh mục?"
      pending={busy}
      confirmLabel="Thêm và nhập vào phiếu"
      tone="primary"
      warning=""
      onClose={() => !busy && setPending(null)}
      onConfirm={() => void confirm()}
    >
      File có mục chưa có trong thư viện và đang được dùng ở phiếu. Khi xác nhận, các mục này được thêm vào thư viện danh mục (giống nút &ldquo;+ Thêm&rdquo; trên phiếu):
      {profiles.length > 0 && (
        <span className="mt-2 block">
          <strong>{profiles.length} thanh profile:</strong> {listCodes(profiles.map((p) => p.code))}
        </span>
      )}
      {accessories.length > 0 && (
        <span className="mt-1 block">
          <strong>{accessories.length} phụ kiện:</strong> {listCodes(accessories.map((a) => a.code))}
        </span>
      )}
      <span className="mt-2 block">Bấm Hủy để không nhập file này.</span>
    </ConfirmDelete>
  );

  const notice = invalid.length > 0 && <ReceiptImportErrors rows={invalid} onClose={() => setInvalid([])} />;

  return { importFile, dialog, notice };
}
