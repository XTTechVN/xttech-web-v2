'use client';

import React from 'react';
import type { GlassCategory, GlassExcelItemData, GlassExcelPreviewRow } from '@/types';
import { GlassExcelRow } from './glass-gasket-excel-row';

interface GlassExcelTableProps {
  rows: GlassExcelPreviewRow[];
  categories: GlassCategory[];
  onUpdateCell: (rowIndex: number, patch: Partial<GlassExcelItemData>) => void;
  onRemoveRow: (rowIndex: number) => void;
}

export function GlassExcelTable({ rows, categories, onUpdateCell, onRemoveRow }: GlassExcelTableProps) {
  return (
    <div className="overflow-x-auto flex-1">
      <table className="w-full text-xs border-collapse min-w-[1250px]">
        <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10 border-b border-slate-200">
          <tr>
            <th className="p-2.5 text-center w-12">#</th>
            <th className="p-2.5 text-left w-36">Trạng thái</th>
            <th className="p-2.5 text-left w-32">Mã quy cách (*)</th>
            <th className="p-2.5 text-left w-56">Tên quy cách (*)</th>
            <th className="p-2.5 text-left w-36">Loại vật tư (*)</th>
            <th className="p-2.5 text-left w-48">Nhóm chủng loại (*)</th>
            <th className="p-2.5 text-right w-24">Dày (mm) (*)</th>
            <th className="p-2.5 text-right w-32">Đơn giá (đ/m²) (*)</th>
            <th className="p-2.5 text-right w-24">KL (kg/m²)</th>
            <th className="p-2.5 text-right w-24">Rộng max</th>
            <th className="p-2.5 text-right w-24">Cao max</th>
            <th className="p-2.5 text-center w-20">Mặc định</th>
            <th className="p-2.5 text-center w-12">Xóa</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <GlassExcelRow
              key={row.rowIndex}
              row={row}
              categories={categories}
              onUpdateCell={onUpdateCell}
              onRemoveRow={onRemoveRow}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
