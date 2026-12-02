'use client';

import { Trash2 } from 'lucide-react';
import { Tag } from '@/components-remake';
import { VAT_RATE_MAP } from '@/config/finance';
import {
  FINANCE_IMPORT_ROW_STATE_MAP,
  TAX_INVOICE_IMPORT_DIRECTION_OPTIONS,
  TAX_INVOICE_IMPORT_STATUS_OPTIONS,
} from '@/config/finance-excel-io';
import type { ImportGroup } from '@/hooks/finance/use-import-session';
import type { ImportResolution, TaxInvoiceImportRow, VatRate } from '@/types';
import { CellCheck, CellDate, CellNumber, CellSelect, CellText, hasFieldError } from './cell-input';
import { ImportIssueList } from './import-issue-cell';
import { ImportResolutionSelect } from './import-resolution-select';

const VAT_RATE_ORDER: VatRate[] = ['10', '8', '5', '0', 'kct', 'kknt'];
const VAT_OPTIONS = VAT_RATE_ORDER.map((value) => ({ value, label: VAT_RATE_MAP[value].shortLabel ?? VAT_RATE_MAP[value].label }));

const HEAD = ['Tình trạng', 'Hướng', 'Ký hiệu', 'Số HĐ', 'Ngày HĐ', 'MST đối tác', 'Tên đối tác', 'Trước thuế', 'Thuế suất', 'Tiền thuế', 'Tổng', 'Trạng thái HĐ', 'KT', ''];

interface Props {
  groups: ImportGroup<TaxInvoiceImportRow>[];
  failedByKey: Record<string, string>;
  /** `can('finance_voucher:update')` */
  canUpdate: boolean;
  onUpdate: (rowKey: string, patch: Partial<TaxInvoiceImportRow>) => void;
  onResolution: (groupKey: string, resolution: ImportResolution) => void;
  onRemove: (groupKey: string) => void;
}

function statusLabel(status: string): string {
  return TAX_INVOICE_IMPORT_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
}

/** Bảng sửa trực tiếp hóa đơn trước khi duyệt: mỗi nhóm là một hóa đơn, hàng phụ hiện lỗi và cách xử lý trùng */
export function TaxInvoiceImportTable({ groups, failedByKey, canUpdate, onUpdate, onResolution, onRemove }: Props) {
  return (
    <div className="overflow-x-auto rounded-block border border-slate-200/80 bg-white">
      <table className="w-full min-w-[78rem] border-collapse text-xs">
        <caption className="sr-only">Danh sách hóa đơn chờ nhập từ Excel</caption>
        <thead className="bg-slate-50 text-left font-semibold text-slate-600">
          <tr>
            {HEAD.map((h, i) => (
              <th key={i} scope="col" className="whitespace-nowrap px-2 py-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((g) => {
          const row = g.rows[0];
          const state = FINANCE_IMPORT_ROW_STATE_MAP[g.state];
          const failed = failedByKey[row.rowKey];
          const dup = row.duplicate;
          const set = (patch: Partial<TaxInvoiceImportRow>) => onUpdate(row.rowKey, patch);
          const bad = (field: string) => hasFieldError(row.issues, field);
          return (
            <tbody key={g.key} className="border-t border-slate-100 align-top">
              <tr>
                <td className="px-2 py-1.5">
                  <Tag tone={state.tone}>{state.label}</Tag>
                  {row.sourceRow !== null && <div className="mt-0.5 text-[11px] text-slate-400">{`Dòng ${row.sourceRow}`}</div>}
                </td>
                <td className="px-1 py-1.5">
                  <CellSelect label="Hướng hóa đơn" value={row.direction} options={TAX_INVOICE_IMPORT_DIRECTION_OPTIONS} onChange={(v) => set({ direction: v })} invalid={bad('direction')} className="min-w-28" />
                </td>
                <td className="px-1 py-1.5">
                  <CellText mono label="Ký hiệu hóa đơn" value={row.invoiceSeries} onChange={(v) => set({ invoiceSeries: v })} invalid={bad('invoiceSeries')} className="w-24" />
                </td>
                <td className="px-1 py-1.5">
                  <CellText mono label="Số hóa đơn" value={row.invoiceNumber} onChange={(v) => set({ invoiceNumber: v })} invalid={bad('invoiceNumber')} className="w-24" />
                </td>
                <td className="px-1 py-1.5">
                  <CellDate label="Ngày hóa đơn" value={row.invoiceDate} onChange={(v) => set({ invoiceDate: v })} invalid={bad('invoiceDate')} />
                </td>
                <td className="px-1 py-1.5">
                  <CellText mono label="MST đối tác" value={row.partnerTaxCode} onChange={(v) => set({ partnerTaxCode: v })} invalid={bad('partnerTaxCode')} className="w-32" />
                </td>
                <td className="px-1 py-1.5">
                  <CellText label="Tên đối tác" value={row.partnerName} onChange={(v) => set({ partnerName: v })} invalid={bad('partnerName')} className="min-w-48" />
                </td>
                <td className="px-1 py-1.5">
                  <CellNumber label="Tiền trước thuế" value={row.taxableAmount} onChange={(v) => set({ taxableAmount: v })} invalid={bad('taxableAmount')} className="w-28" />
                </td>
                <td className="px-1 py-1.5">
                  <CellSelect label="Thuế suất" value={row.vatRate} options={VAT_OPTIONS} onChange={(v) => set({ vatRate: v })} invalid={bad('vatRate')} className="min-w-24" />
                </td>
                <td className="px-1 py-1.5">
                  <CellNumber label="Tiền thuế" value={row.vatAmount} onChange={(v) => set({ vatAmount: v })} invalid={bad('vatAmount')} className="w-24" />
                </td>
                <td className="px-1 py-1.5">
                  <CellNumber label="Tổng thanh toán" value={row.totalAmount} onChange={(v) => set({ totalAmount: v })} invalid={bad('totalAmount')} className="w-28" />
                </td>
                <td className="px-1 py-1.5">
                  <CellSelect label="Trạng thái hóa đơn" value={row.status} options={TAX_INVOICE_IMPORT_STATUS_OPTIONS} onChange={(v) => set({ status: v })} invalid={bad('status')} className="min-w-32" />
                </td>
                <td className="px-2 py-2 text-center">
                  <CellCheck label="Đủ điều kiện khấu trừ" checked={row.isTaxDeductible} onChange={(v) => set({ isTaxDeductible: v })} />
                </td>
                <td className="px-1 py-1.5">
                  <button
                    type="button"
                    aria-label={`Bỏ hóa đơn ${row.invoiceSeries}-${row.invoiceNumber} khỏi lô`}
                    onClick={() => onRemove(g.key)}
                    className="inline-flex size-8 items-center justify-center rounded-control text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                </td>
              </tr>
              {(row.issues.length > 0 || failed || dup) && (
                <tr>
                  <td />
                  <td colSpan={HEAD.length - 1} className="space-y-1.5 px-1 pb-2">
                    <ImportIssueList issues={row.issues} failedMessage={failed} />
                    {dup && (
                      <ImportResolutionSelect
                        duplicate={dup}
                        resolution={row.resolution}
                        canUpdate={canUpdate}
                        allowUpdateStatus
                        existingText={`Đã có hóa đơn ${dup.existingLabel} (${statusLabel(dup.existingStatus)})${dup.existingVoucherNo ? `, gắn phiếu ${dup.existingVoucherNo}` : ''}.`}
                        onChange={(r) => onResolution(g.key, r)}
                        onRemove={() => onRemove(g.key)}
                      />
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
