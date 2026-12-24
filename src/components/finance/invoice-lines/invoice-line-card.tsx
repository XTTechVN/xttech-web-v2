'use client';

import { Checkbox, Input } from '@/components';
import { Select, Tag, type SelectOption } from '@/components-remake';
import { toDisplayUnit } from '@/components/warehouse/utils/unit-mapping';
import { DISPOSITION_OPTIONS, LINE_TYPE_MAP, SUGGESTION_CONFIDENCE_MAP } from '@/config/finance-settlement';
import type { Disposition, TaxInvoiceLine, WarehouseItem } from '@/types';
import { cn, formatCurrency } from '@/utils';
import { defaultFactor, pickSuggestion, stockQuantity, type LineDraft } from './line-draft';

interface Props {
  line: TaxInvoiceLine;
  draft: LineDraft;
  items: WarehouseItem[];
  itemOptions: SelectOption[];
  accountOptions: SelectOption[];
  projectOptions: SelectOption[];
  /** Không có NCC thì không ghi nhớ được */
  canRemember: boolean;
  disabled: boolean;
  error: string | null;
  onChange: (patch: Partial<LineDraft>) => void;
}

export function InvoiceLineCard({ line, draft, items, itemOptions, accountOptions, projectOptions, canRemember, disabled, error, onChange }: Props) {
  const item = items.find((i) => i.id === draft.warehouseItemId);
  const unit = item?.unit ?? (draft.warehouseItemId === line.warehouseItemId ? line.warehouseUnit : null);
  const unitLabel = unit ? toDisplayUnit(unit) : 'đơn vị';
  const factor = Number(draft.conversionFactor) || 0;
  // Không tải được danh sách kho thì vẫn hiện tên vật tư đã ghép
  const options =
    !item && line.warehouseItemId && line.warehouseItemName
      ? [...itemOptions, { value: String(line.warehouseItemId), label: line.warehouseItemName, hint: line.warehouseItemCode ?? undefined }]
      : itemOptions;

  return (
    <li className={cn('flex flex-col gap-3 rounded-block border bg-white p-3', error ? 'border-red-300' : 'border-slate-200/80')}>
      <div className="flex items-start justify-between gap-3 text-sm">
        <div className="min-w-0">
          <p className="font-medium text-slate-900 [overflow-wrap:anywhere]">
            {line.lineNo}. {line.itemName}
          </p>
          <p className="text-xs tabular-nums text-slate-500">
            {[
              line.itemCode && `Mã ${line.itemCode}`,
              line.quantity !== null && `${line.quantity.toLocaleString('vi-VN')} ${line.unitText ?? ''}`,
              line.unitPrice !== null && `đơn giá ${line.unitPrice.toLocaleString('vi-VN')}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-none flex-col items-end gap-1">
          <span className="font-mono font-semibold tabular-nums text-slate-900">{formatCurrency(line.amount)}</span>
          {line.lineType !== 'goods' && <Tag tone={LINE_TYPE_MAP[line.lineType].tone}>{LINE_TYPE_MAP[line.lineType].label}</Tag>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
        <Select label="Cách xử lý" side value={draft.disposition} disabled={disabled} options={DISPOSITION_OPTIONS} onChange={(v) => onChange({ disposition: v as Disposition })} />
        {draft.disposition === 'stock' && (
          <Select
            label="Vật tư kho"
            side
            searchable
            disabled={disabled}
            placeholder="Tìm vật tư..."
            clearLabel="Bỏ ghép"
            value={draft.warehouseItemId ? String(draft.warehouseItemId) : ''}
            options={options}
            onChange={(v) => {
              const next = items.find((i) => String(i.id) === v);
              const suggestion = line.suggestions.find((s) => String(s.warehouseItemId) === v);
              onChange({
                warehouseItemId: v ? Number(v) : null,
                conversionFactor: next ? defaultFactor(line, next.unit, suggestion?.conversionFactor) : '',
              });
            }}
          />
        )}
        {draft.disposition === 'expense' && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Select label="Tài khoản chi phí *" side searchable disabled={disabled} placeholder="Chọn tài khoản" value={draft.expenseAccountId ? String(draft.expenseAccountId) : ''} options={accountOptions} onChange={(v) => onChange({ expenseAccountId: v ? Number(v) : null })} />
            <Select label="Dự án" side searchable disabled={disabled} placeholder="Không gắn dự án" clearLabel="Không gắn dự án" value={draft.projectId ? String(draft.projectId) : ''} options={projectOptions} onChange={(v) => onChange({ projectId: v ? Number(v) : null })} />
          </div>
        )}
      </div>

      {draft.disposition === 'stock' && (
        <>
          {!disabled && line.suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Gợi ý vật tư">
              {line.suggestions.map((s) => (
                <button
                  key={s.warehouseItemId}
                  type="button"
                  aria-pressed={s.warehouseItemId === draft.warehouseItemId}
                  onClick={() => onChange(pickSuggestion(line, s))}
                  className={cn(
                    'min-h-11 max-w-full cursor-pointer rounded-control border px-3 py-1 text-left text-xs md:min-h-10',
                    s.warehouseItemId === draft.warehouseItemId ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 text-slate-700 md:hover:bg-slate-50',
                  )}
                >
                  <span className="block font-medium [overflow-wrap:anywhere]">{s.itemName}</span>
                  <span className="block text-slate-500">
                    {s.itemCode} · {SUGGESTION_CONFIDENCE_MAP[s.confidence]}
                  </span>
                </button>
              ))}
            </div>
          )}
          {draft.warehouseItemId && (
            <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
              <Input
                label={`1 ${line.unitText || 'đơn vị'} trên hóa đơn = ? ${unitLabel} trong kho`}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                fullWidth
                disabled={disabled}
                value={draft.conversionFactor}
                onChange={(e) => onChange({ conversionFactor: e.target.value })}
              />
              <p className="text-sm tabular-nums text-slate-600">
                Số lượng kho: <strong className="text-slate-900">{factor > 0 ? `${stockQuantity(line.quantity, factor).toLocaleString('vi-VN')} ${unitLabel}` : '-'}</strong>
              </p>
            </div>
          )}
          {draft.warehouseItemId && canRemember && (
            <Checkbox label="Nhớ cho lần sau" disabled={disabled} checked={draft.remember} onChange={(e) => onChange({ remember: e.target.checked })} />
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
