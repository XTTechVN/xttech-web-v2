'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Sparkles } from 'lucide-react';
import { getAllWarehouseItems } from '@/actions/warehouse';
// Giữ `Select` cũ trong lưới dòng chứng từ: bản mới không đổi giá trị bằng phím mũi tên và mất tiêu điểm sau khi chọn
import { Select } from '@/components';
import { Button } from '@/components-remake';
import { useCan } from '@/hooks';
import { formatCurrency } from '@/utils/currency';
import type { AutoPostingTemplate, VoucherType } from '@/types';
import {
  computeDraftTotals,
  createEmptyDraftLine,
  lineUsesStockAccount,
  nextTempLineId,
  type VoucherDraftLine,
  type VoucherMasterLookups,
} from './voucher-editor.constants';
import { AccountantLineRow } from './accountant-line-row';

export interface AccountantLinesGridProps {
  lines: VoucherDraftLine[];
  lookups: VoucherMasterLookups;
  voucherType: VoucherType;
  headerBankAccountId: number | null;
  disabled?: boolean;
  onChangeLines: (nextLines: VoucherDraftLine[]) => void;
  onApplyTemplate: (template: AutoPostingTemplate) => void;
}

export function AccountantLinesGrid({
  lines,
  lookups,
  voucherType,
  headerBankAccountId,
  disabled = false,
  onChangeLines,
  onApplyTemplate,
}: AccountantLinesGridProps) {
  const activeTemplates = useMemo(
    () =>
      lookups.templates
        .filter((t) => t.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [lookups.templates],
  );

  const matchingTemplates = useMemo(() => {
    const exact = activeTemplates.filter((t) => t.voucherType === voucherType);
    return exact.length > 0 ? exact : activeTemplates;
  }, [activeTemplates, voucherType]);

  const totals = useMemo(() => computeDraftTotals(lines), [lines]);

  // Danh sách mặc định chỉ có 200 vật tư đầu; có dòng tài khoản kho thì tải đủ
  const { can } = useCan();
  const { data: allItems } = useQuery({
    queryKey: ['finance', 'lookups', 'warehouse-items', 'all'],
    queryFn: getAllWarehouseItems,
    enabled: can('warehouse_item:read') && lines.some((l) => lineUsesStockAccount(l, lookups.accounts)),
    staleTime: 60_000,
  });
  const rowLookups = useMemo(
    () => (allItems ? { ...lookups, warehouseItems: allItems.items } : lookups),
    [lookups, allItems],
  );

  const handleUpdateLine = (tempId: string, patch: Partial<VoucherDraftLine>) => {
    onChangeLines(lines.map((l) => (l.tempId === tempId ? { ...l, ...patch } : l)));
  };

  const handleDuplicateLine = (source: VoucherDraftLine) => {
    onChangeLines([...lines, { ...source, tempId: nextTempLineId() }]);
  };

  const handleRemoveLine = (tempId: string) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((l) => l.tempId !== tempId));
  };

  const handleAddLine = () => {
    const first = lines[0];
    onChangeLines([
      ...lines,
      createEmptyDraftLine({
        description: first?.description || '',
        projectId: first?.projectId ?? null,
        departmentId: first?.departmentId ?? null,
        customerId: first?.customerId ?? null,
        supplierId: first?.supplierId ?? null,
        employeeId: first?.employeeId ?? null,
      }),
    ]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-2 rounded-block border border-slate-200/80 bg-slate-50 p-2.5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Sparkles size={14} className="text-primary shrink-0" />
          <span>Áp dụng nhanh Mẫu định khoản:</span>
        </div>
        <div className="w-full sm:w-80">
          <Select
            fullWidth
            searchable
            disabled={disabled}
            placeholder="Chọn mẫu để tự điền Nợ/Có..."
            value=""
            options={matchingTemplates.map((t) => ({
              value: t.id,
              label: `${t.name} (${t.debitAccountCode || '?'} → ${t.creditAccountCode || '?'})`,
            }))}
            onChange={(e) => {
              const id = Number(e.target.value);
              const tpl = matchingTemplates.find((t) => t.id === id);
              if (tpl) onApplyTemplate(tpl);
            }}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {lines.map((line, idx) => (
          <AccountantLineRow
            key={line.tempId}
            line={line}
            index={idx}
            lookups={rowLookups}
            headerBankAccountId={headerBankAccountId}
            canDelete={lines.length > 1}
            disabled={disabled}
            onUpdate={handleUpdateLine}
            onDuplicate={handleDuplicateLine}
            onRemove={handleRemoveLine}
          />
        ))}
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-block border border-primary/20 bg-primary/5 p-3 sm:flex-row sm:items-center">
        <Button
          variant="outline"
          disabled={disabled}
          icon={<Plus size={16} />}
          onClick={handleAddLine}
        >
          Thêm dòng hạch toán
        </Button>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500">Tiền hàng / Gốc: </span>
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {formatCurrency(totals.subtotal)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Thuế GTGT: </span>
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {formatCurrency(totals.vatTotal)}
            </span>
          </div>
          <div>
            <span className="text-slate-600 font-semibold">Tổng cộng: </span>
            <span className="font-mono tabular-nums font-bold text-primary text-sm">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
