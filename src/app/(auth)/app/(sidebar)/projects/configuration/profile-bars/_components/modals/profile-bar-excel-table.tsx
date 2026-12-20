'use client';

import React from 'react';
import type { Brand, DoorSeries, ProfileSection, ProfileBarExcelItemData, ProfileBarExcelPreviewRow } from '@/types';
import { ProfileBarExcelRow } from './profile-bar-excel-row';

interface ProfileBarExcelTableProps {
  rows: ProfileBarExcelPreviewRow[];
  brands: Brand[];
  seriesList: DoorSeries[];
  sectionsList: ProfileSection[];
  onUpdateCell: (rowIndex: number, patch: Partial<ProfileBarExcelItemData>) => void;
  onRemoveRow: (rowIndex: number) => void;
}

export function ProfileBarExcelTable({ rows, brands, seriesList, sectionsList, onUpdateCell, onRemoveRow }: ProfileBarExcelTableProps) {
  return (
    <div className="overflow-x-auto flex-1">
      <table className="w-full text-xs border-collapse min-w-[1700px]">
        <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10 border-b border-slate-200">
          <tr>
            <th className="p-2.5 text-center w-12">#</th>
            <th className="p-2.5 text-left w-36">Trạng thái</th>
            <th className="p-2.5 text-left w-32">Mã thanh (*)</th>
            <th className="p-2.5 text-left w-52">Tên thanh (*)</th>
            <th className="p-2.5 text-left w-40">Hãng nhôm (*)</th>
            <th className="p-2.5 text-left w-44">Hệ nhôm (*)</th>
            <th className="p-2.5 text-left w-40">Vai trò (*)</th>
            <th className="p-2.5 text-right w-28">Tỷ trọng (*)</th>
            <th className="p-2.5 text-left w-48">Cách tính giá</th>
            <th className="p-2.5 text-right w-32">Đơn giá cố định</th>
            <th className="p-2.5 text-right w-24">Dài (mm)</th>
            <th className="p-2.5 text-right w-24">Cao (mm)</th>
            <th className="p-2.5 text-right w-20">Trừ cánh</th>
            <th className="p-2.5 text-right w-20">Trừ nẹp</th>
            <th className="p-2.5 text-right w-20">Trừ kính</th>
            <th className="p-2.5 text-right w-20">Trừ đố</th>
            <th className="p-2.5 text-left w-36">Mặt cắt SVG</th>
            <th className="p-2.5 text-center w-12">Xóa</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <ProfileBarExcelRow
              key={row.rowIndex}
              row={row}
              brands={brands}
              seriesList={seriesList}
              sectionsList={sectionsList}
              onUpdateCell={onUpdateCell}
              onRemoveRow={onRemoveRow}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
