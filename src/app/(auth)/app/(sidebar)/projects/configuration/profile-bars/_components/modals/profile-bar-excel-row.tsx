'use client';

import React, { memo } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import { DeferredInput } from '@/components/excel-grid';
import { ProfileBarExcelPriceCells } from './profile-bar-excel-price-cells';
import type { Brand, DoorSeries, ProfileSection, ProfileBarExcelItemData, ProfileBarExcelPreviewRow } from '@/types';

const BAR_TYPE_OPTIONS = [
  { value: 'FRAME', label: 'Khung bao (FRAME)' },
  { value: 'SASH', label: 'Cánh cửa (SASH)' },
  { value: 'MULLION', label: 'Đố chia (MULLION)' },
  { value: 'BEAD', label: 'Nẹp kính (BEAD)' },
  { value: 'TRACK', label: 'Ray trượt (TRACK)' },
  { value: 'COVER', label: 'Ốp / Nắp che (COVER)' },
  { value: 'CORNER', label: 'Ke góc (CORNER)' },
  { value: 'OTHER', label: 'Khác (OTHER)' },
];

interface ProfileBarExcelRowProps {
  row: ProfileBarExcelPreviewRow;
  brands: Brand[];
  seriesList: DoorSeries[];
  sectionsList: ProfileSection[];
  onUpdateCell: (rowIndex: number, patch: Partial<ProfileBarExcelItemData>) => void;
  onRemoveRow: (rowIndex: number) => void;
}

function ProfileBarExcelRowComponent({
  row,
  brands,
  seriesList,
  sectionsList,
  onUpdateCell,
  onRemoveRow,
}: ProfileBarExcelRowProps) {
  const rowSeries = seriesList.filter((s) => !row.data.brandId || s.brandId === Number(row.data.brandId));
  const isErr = row.action === 'ERROR';
  const isUpd = row.action === 'UPDATE';

  return (
    <tr className={isErr ? 'bg-rose-50/40' : isUpd ? 'bg-blue-50/20' : 'hover:bg-slate-50/70'}>
      <td className="p-2 text-center tabular-nums text-slate-400">{row.rowIndex}</td>
      <td className="p-2">
        {isErr ? (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 w-fit">
              <AlertTriangle size={11} /> Lỗi dữ liệu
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
          placeholder="Mã thanh..."
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs tabular-nums"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          value={row.data.name ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { name: raw })}
          placeholder="Tên thanh..."
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        />
        {isUpd && row.oldData && row.oldData.name !== row.data.name && (
          <div className="text-[10px] text-slate-400 mt-0.5 truncate">Cũ: {row.oldData.name}</div>
        )}
      </td>
      <td className="p-1.5">
        <select
          value={row.data.brandId ?? ''}
          onChange={(e) =>
            onUpdateCell(row.rowIndex, {
              brandId: e.target.value ? Number(e.target.value) : null,
            })
          }
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          <option value="">-- Chọn hãng --</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} - {b.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5">
        <select
          value={row.data.seriesId ?? ''}
          onChange={(e) =>
            onUpdateCell(row.rowIndex, {
              seriesId: e.target.value ? Number(e.target.value) : null,
            })
          }
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          <option value="">-- Chọn hệ nhôm --</option>
          {rowSeries.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} - {s.name}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5">
        <select
          value={row.data.barType}
          onChange={(e) => onUpdateCell(row.rowIndex, { barType: e.target.value })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          {BAR_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.001"
          value={row.data.weightPerM ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { weightPerM: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
        {isUpd && row.oldData && row.oldData.weightPerM !== row.data.weightPerM && (
          <div className="text-[10px] text-amber-600 text-right mt-0.5">Cũ: {row.oldData.weightPerM}</div>
        )}
      </td>
      <ProfileBarExcelPriceCells row={row} onUpdateCell={onUpdateCell} />
      <td className="p-1.5">
        <DeferredInput
          type="number"
          value={row.data.barLengthMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { barLengthMm: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.sectionHeightMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { sectionHeightMm: Number(raw) })}
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.deductSashMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { deductSashMm: Number(raw) })}
          className="w-full h-8 px-1.5 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.deductBeadMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { deductBeadMm: Number(raw) })}
          className="w-full h-8 px-1.5 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.deductGlassMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { deductGlassMm: Number(raw) })}
          className="w-full h-8 px-1.5 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <DeferredInput
          type="number"
          step="0.1"
          value={row.data.deductMullionMm ?? ''}
          onCommit={(raw) => onUpdateCell(row.rowIndex, { deductMullionMm: Number(raw) })}
          className="w-full h-8 px-1.5 border border-slate-200 rounded bg-white text-xs text-right"
        />
      </td>
      <td className="p-1.5">
        <select
          value={row.data.sectionLibraryId ?? ''}
          onChange={(e) =>
            onUpdateCell(row.rowIndex, {
              sectionLibraryId: e.target.value ? Number(e.target.value) : null,
            })
          }
          className="w-full h-8 px-2 border border-slate-200 rounded bg-white text-xs"
        >
          <option value="">-- Không chọn --</option>
          {sectionsList.map((sec) => (
            <option key={sec.id} value={sec.id}>
              {sec.code}
            </option>
          ))}
        </select>
      </td>
      <td className="p-1.5 text-center">
        <button
          type="button"
          onClick={() => onRemoveRow(row.rowIndex)}
          className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition cursor-pointer"
          title="Xóa dòng này"
        >
          <Trash2 size={14} />
        </button>
      </td>
    </tr>
  );
}

export const ProfileBarExcelRow = memo(ProfileBarExcelRowComponent);
