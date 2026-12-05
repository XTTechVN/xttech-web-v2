'use client';

import React, { memo } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import { DeferredInput } from '@/components/excel-grid';
import type { GlassCategory, GlassExcelItemData, GlassExcelPreviewRow } from '@/types';
import { getCategoryMaterialType } from '../glass-category-sidebar';

const MATERIAL_TYPE_OPTIONS: Array<{ value: 'glass' | 'panel' | 'screen_mesh'; label: string }> = [
  { value: 'glass', label: 'Kính (glass)' },
  { value: 'panel', label: 'Tấm Pano (panel)' },
  { value: 'screen_mesh', label: 'Lưới muỗi (screen_mesh)' },
];

interface GlassExcelRowProps {
  row: GlassExcelPreviewRow;
  categories: GlassCategory[];
  onUpdateCell: (rowIndex: number, patch: Partial<GlassExcelItemData>) => void;
  onRemoveRow: (rowIndex: number) => void;
}

function GlassExcelRowComponent({ row, categories, onUpdateCell, onRemoveRow }: GlassExcelRowProps) {
  const filteredCats = categories.filter((c) => getCategoryMaterialType(c) === row.data.materialType);
  const isErr = row.action === 'ERROR';
  const isUpd = row.action === 'UPDATE';

  return (
    <tr className={isErr ? 'bg-rose-50/40' : isUpd ? 'bg-blue-50/20' : 'hover:bg-slate-50/70'}>
      <td className="p-2 text-center tabular-nums text-slate-400">{row.rowIndex}</td>
      <td className="p-2">
        {isErr ? (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 w-fit">
              <AlertTriangle size={11} /> Lỗi
            </span>
            <span className="text-[11px] text-rose-600 font-medium leading-tight">{row.errors.join(', ')}</span>
          </div>
        ) : isUpd ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">
            <RefreshCw size={11} /> Cập nhật
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={11} /> Thêm mới
          </span>
        )}
      </td>
      <td className="p-1.5">
        <DeferredInput
          value={row.data.code ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { code: raw })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs tabular-nums"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          value={row.data.name ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { name: raw })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        />
        {isUpd && row.oldData && row.oldData.name !== row.data.name && (
          <div className="text-[10px] text-slate-400 mt-0.5 truncate">Cũ: {row.oldData.name}</div>
        )}
      </td>
      <td className="p-1.5">
        <select
          value={row.data.materialType}
          onChange={(e) =>
            onUpdateCell(row.rowIndex, {
              materialType: e.target.value as 'glass' | 'panel' | 'screen_mesh',
            })
          }
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          {MATERIAL_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5">
        <select
          value={row.data.categoryId ?? ''}
          onChange={(e) =>
            onUpdateCell(row.rowIndex, {
              categoryId: e.target.value ? Number(e.target.value) : null,
            })
          }
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          <option value="">-- Chọn nhóm --</option>
          {(filteredCats.length > 0 ? filteredCats : categories).map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.thicknessMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { thicknessMm: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          value={row.data.unitPrice ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { unitPrice: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
        {isUpd && row.oldData && row.oldData.unitPrice !== row.data.unitPrice && (
          <div className="text-[10px] text-amber-600 text-right mt-0.5">Cũ: {row.oldData.unitPrice.toLocaleString('vi-VN')}</div>
        )}
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.weightPerM2 ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { weightPerM2: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          value={row.data.maxWidthMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { maxWidthMm: raw ? Number(raw) : null })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          value={row.data.maxHeightMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { maxHeightMm: raw ? Number(raw) : null })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5 text-center">
        <input
          type="checkbox"
          checked={row.data.isDefault}
          onChange={(e) => onUpdateCell(row.rowIndex, { isDefault: e.target.checked })}
          className="w-4 h-4 accent-primary cursor-pointer"
        />
      </td>
      <td className="p-1.5 text-center">
        <button
          type="button"
          onClick={() => onRemoveRow(row.rowIndex)}
          className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </td>
    </tr>
  );
}

export const GlassExcelRow = memo(GlassExcelRowComponent);
