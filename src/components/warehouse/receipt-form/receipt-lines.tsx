'use client';

import { useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
import type { ReceiptType, WarehouseItem } from '@/types';
import { cn } from '@/utils/cn';
import { downloadReceiptTemplateExcel } from '../utils/excel-template';
import type { ReceiptParty } from '../utils/receipt-excel-builder';
import { money } from '../utils/format';
import { ReceiptRow } from './receipt-row';
import { loadCatalogMeta, toTemplateMeta } from './receipt-new-items';
import { newRow, rowTotal, withCostPrice, withKgPrice, type FormRow } from './receipt-rows';
import { RECEIPT_COLOR_SUGGESTIONS, RECEIPT_COLUMNS } from './receipt.constants';
import { useReceiptCatalog } from './use-receipt-catalog';
import { useReceiptImport } from './use-receipt-import';

interface Props {
  rows: FormRow[];
  items: WarehouseItem[];
  receiptType: ReceiptType;
  /** Trả hàng NCC: chỉ vật tư trong kho, đơn giá theo giá vốn */
  returnMode?: boolean;
  /** Dự án và khách hàng ghi vào đầu file mẫu phiếu xuất */
  party?: ReceiptParty;
  onChange: (rows: FormRow[]) => void;
  /** Có thì mỗi dòng có lối "+ Thêm thanh profile / phụ kiện mới"; nơi gọi mở drawer rồi điền kết quả vào dòng */
  onAddNew?: (rowId: string, kind: 'profile' | 'accessory') => void;
  errors?: string;
}

const COLOR_LIST_ID = 'receipt-color-suggestions';

// Danh sách vật tư của phiếu dạng bảng, mỗi món một dòng; chọn từ kho, thư viện (phiếu nhập) hoặc nhập tay; có tải mẫu và nhập file Excel
export function ReceiptLines({ rows, items, receiptType, returnMode, party, onChange, onAddNew, errors }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const catalog = useReceiptCatalog(receiptType === 'import', items);
  const queryClient = useQueryClient();
  const { can } = useCan();

  const addRow = () => {
    onChange([...rows, newRow()]);
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: 'nearest' }));
  };

  const { importFile, dialog, notice } = useReceiptImport({ receiptType, returnMode, items, library: catalog.library, onChange });

  // Phiếu nhập có quyền tạo danh mục: file mẫu thêm hai tab khai thanh profile / phụ kiện mới (cần danh sách hãng, hệ nhôm, danh mục)
  const downloadTemplate = async () => {
    const sheet = catalog.library?.sheet;
    if (!sheet || !can('catalog:create')) return downloadReceiptTemplateExcel(receiptType, items, party, sheet);
    try {
      const meta = toTemplateMeta(await loadCatalogMeta(queryClient));
      downloadReceiptTemplateExcel(receiptType, items, party, { ...sheet, meta });
    } catch {
      toast.error('Không tải được danh mục hãng và hệ nhôm nên file mẫu chưa có tab khai thanh profile / phụ kiện mới.');
      downloadReceiptTemplateExcel(receiptType, items, party, sheet);
    }
  };

  const shown = returnMode ? withCostPrice(rows, items) : rows;
  const total = shown.reduce((s, r) => s + rowTotal(r), 0);

  return (
    <section className="flex flex-col gap-3 lg:min-h-0 lg:flex-1" aria-label="Danh sách vật tư">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-heading text-sm font-semibold text-slate-900">Danh sách vật tư ({rows.length})</h4>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={importFile} className="hidden" />
          <Button variant="outline" icon={<Download size={16} />} iconOnly="mobile" onClick={() => void downloadTemplate()}>
            Tải mẫu Excel
          </Button>
          <Button variant="outline" icon={<Upload size={16} />} iconOnly="mobile" onClick={() => fileRef.current?.click()}>
            Nhập file Excel
          </Button>
          <Button variant="outline" icon={<Plus size={16} />} onClick={addRow}>
            Thêm dòng
          </Button>
        </div>
      </div>

      {notice}

      {catalog.loading && (
        <p role="status" className="text-xs text-slate-500">
          Đang tải thư viện vật tư...
        </p>
      )}
      {catalog.error && (
        <p role="alert" className="text-xs text-amber-700">
          Không tải được thư viện vật tư.{' '}
          <button type="button" className="cursor-pointer font-semibold underline" onClick={catalog.retry}>
            Thử lại
          </button>
        </p>
      )}

      <datalist id={COLOR_LIST_ID}>
        {RECEIPT_COLOR_SUGGESTIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {/* Một khung cuộn hai chiều để đầu bảng dính được; hẹp hơn bề rộng bảng thì cuộn ngang, không bóp cột */}
      <div className="lg:min-h-40 lg:flex-1 lg:overflow-auto lg:rounded-block lg:border lg:border-slate-200/80">
        <table className="block w-full lg:table lg:min-w-300 lg:table-fixed lg:border-separate lg:border-spacing-0">
          <caption className="sr-only">Danh sách vật tư của phiếu kho</caption>
          <thead className="hidden lg:table-header-group">
            <tr>
              {RECEIPT_COLUMNS.map((c) => (
                <th
                  key={c.label || 'actions'}
                  scope="col"
                  className={cn('sticky top-0 z-10 bg-slate-50 px-2 py-2.5 text-left text-xs font-semibold text-slate-600', c.width, c.className)}
                >
                  {c.label || <span className="sr-only">Xóa dòng</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="flex flex-col gap-3 lg:table-row-group">
            {shown.map((r, idx) => (
              <ReceiptRow
                key={r.id}
                row={r}
                index={idx + 1}
                items={items}
                library={catalog.library}
                colorListId={COLOR_LIST_ID}
                removable={rows.length > 1}
                returnMode={returnMode}
                onAddNew={onAddNew && ((kind) => onAddNew(r.id, kind))}
                // Đổi màu, đổi giá kg... đều tính lại giá quy đổi tại một chỗ
                onPatch={(p) =>
                  onChange(
                    rows.map((x) => {
                      if (x.id !== r.id) return x;
                      const next = { ...x, ...p };
                      return withKgPrice(next, catalog.library?.kgSpec(next) ?? null);
                    }),
                  )
                }
                onRemove={() => onChange(rows.filter((x) => x.id !== r.id))}
              />
            ))}
          </tbody>
        </table>
        <div ref={endRef} />
      </div>
      {errors && (
        <p role="alert" className="text-xs text-red-600">
          {errors}
        </p>
      )}

      <p className="flex items-baseline justify-end gap-3 border-t border-slate-100 pt-3 text-sm text-slate-500">
        Tổng tiền phiếu
        <strong className="font-heading text-lg font-semibold tabular-nums text-slate-900">{money(total)}</strong>
      </p>
      {dialog}
    </section>
  );
}
