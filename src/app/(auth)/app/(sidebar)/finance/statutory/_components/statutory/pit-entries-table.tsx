'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { CurrencyInput, Input } from '@/components';
import { LEDGER_CLASS, LedgerTable } from '@/components/finance/shared';
import type { PitContractCategory, PitEntryInput, PitEntryStatus } from '@/types';
import { cn } from '@/utils';
import { PIT_CATEGORY_OPTIONS } from './statutory-tax.constants';

export interface PitEntriesTableProps {
  rows: PitEntryInput[];
  onUpdateRow: (idx: number, patch: Partial<PitEntryInput>) => void;
  onRemoveRow: (idx: number) => void;
}

const NATIVE_SELECT =
  'h-9 w-full rounded-control border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-primary focus:ring-1 focus:ring-primary/30';

export function PitEntriesTable({
  rows,
  onUpdateRow,
  onRemoveRow,
}: PitEntriesTableProps) {
  const { th, td } = LEDGER_CLASS;
  const cell = cn(td, 'p-2');

  return (
    <LedgerTable caption="Bảng kê khấu trừ thuế TNCN" tableClassName="min-w-5xl">
      <thead className={LEDGER_CLASS.head}>
        <tr>
          <th scope="col" className={cn(th, 'min-w-40')}>Họ và tên *</th>
          <th scope="col" className={cn(th, 'w-32')}>MST / CCCD</th>
          <th scope="col" className={cn(th, 'w-44')}>Nhóm HĐ</th>
          <th scope="col" className={cn(th, 'w-36 text-right')}>TN chịu thuế</th>
          <th scope="col" className={cn(th, 'w-32 text-right')}>Giảm trừ BT+NPT</th>
          <th scope="col" className={cn(th, 'w-32 text-right')}>Thuế TNCN</th>
          <th scope="col" className={cn(th, 'w-32 text-center')}>Trạng thái</th>
          <th scope="col" className={cn(th, 'w-10')}>
            <span className="sr-only">Xóa dòng</span>
          </th>
        </tr>
      </thead>
      <tbody className={LEDGER_CLASS.body}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={8} className="p-8 text-center text-slate-500">
              Chưa có dữ liệu bảng kê TNCN. Bấm &quot;Đồng bộ từ Sổ cái TK 334 / 3335&quot; hoặc &quot;Nhập Excel Bảng lương&quot;.
            </td>
          </tr>
        ) : (
          rows.map((row, idx) => (
            <tr key={idx} className={LEDGER_CLASS.row}>
              <td className={cell}>
                <Input
                  value={row.fullName}
                  placeholder="Nguyễn Văn A..."
                  className="h-8 text-xs"
                  onChange={(e) => onUpdateRow(idx, { fullName: e.target.value })}
                  fullWidth
                />
              </td>
              <td className={cell}>
                <Input
                  value={row.taxCode || row.idNumber || ''}
                  placeholder="MST / CCCD"
                  className="h-8 text-xs font-mono"
                  onChange={(e) => onUpdateRow(idx, { taxCode: e.target.value || null })}
                  fullWidth
                />
              </td>
              <td className={cell}>
                <select
                  aria-label="Nhóm hợp đồng"
                  value={row.contractCategory}
                  onChange={(e) =>
                    onUpdateRow(idx, {
                      contractCategory: e.target.value as PitContractCategory,
                    })
                  }
                  className={NATIVE_SELECT}
                >
                  {PIT_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </td>
              <td className={cell}>
                <CurrencyInput
                  value={row.grossTaxableIncome || ''}
                  className="h-8 text-xs font-mono tabular-nums text-right"
                  onChange={(val) => onUpdateRow(idx, { grossTaxableIncome: val })}
                />
              </td>
              <td className={cell}>
                <CurrencyInput
                  value={(row.personalDeduction || 0) + (row.dependentDeduction || 0) || ''}
                  className="h-8 text-xs font-mono tabular-nums text-right"
                  onChange={(val) =>
                    onUpdateRow(idx, { personalDeduction: val, dependentDeduction: 0 })
                  }
                />
              </td>
              <td className={cell}>
                <CurrencyInput
                  value={row.withheldPitAmount || ''}
                  className="h-8 text-xs font-mono tabular-nums text-right font-semibold text-primary"
                  onChange={(val) => onUpdateRow(idx, { withheldPitAmount: val })}
                />
              </td>
              <td className={cn(cell, 'text-center')}>
                <select
                  aria-label="Trạng thái dòng"
                  value={row.status || 'verified'}
                  onChange={(e) =>
                    onUpdateRow(idx, { status: e.target.value as PitEntryStatus })
                  }
                  className={cn(NATIVE_SELECT, 'text-xs')}
                >
                  <option value="draft_needs_payroll_reconcile">Nháp cần ĐC</option>
                  <option value="verified">Đã xác nhận</option>
                </select>
              </td>
              <td className={cn(cell, 'text-center')}>
                <button
                  type="button"
                  aria-label="Xóa dòng"
                  onClick={() => onRemoveRow(idx)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-control text-slate-400 active:text-red-600 md:hover:bg-red-50 md:hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </LedgerTable>
  );
}
