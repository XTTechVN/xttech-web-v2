'use client';

import React from 'react';
import type { Brand, AccessoryCategory, AccessoryExcelItemData, AccessoryExcelPreviewRow } from '@/types';
import { AccessoryExcelRow } from './accessory-excel-row';

interface AccessoryExcelTableProps {
  rows: AccessoryExcelPreviewRow[];
  brands: Brand[];
  categories: AccessoryCategory[];
  uploadingRowIndices?: ReadonlySet<number>;
  onUpdateCell: (rowIndex: number, patch: Partial<AccessoryExcelItemData>) => void;
  onUploadRowImage: (rowIndex: number, file: File) => void;
  onRemoveRow: (rowIndex: number) => void;
}

export function AccessoryExcelTable({
  rows,
  brands,
  categories,
  uploadingRowIndices,
  onUpdateCell,
  onUploadRowImage,
  onRemoveRow,
}: AccessoryExcelTableProps) {
  return (
    <div className="overflow-x-auto flex-1">
      <table className="w-full text-xs border-collapse min-w-305">
        <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10 border-b border-slate-200">
          <tr>
            <th className="p-2.5 text-center w-12">#</th>
            <th className="p-2.5 text-left w-36">Trạng thái</th>
            <th className="p-2.5 text-center w-20">Hình ảnh</th>
            <th className="p-2.5 text-left w-36">Mã phụ kiện (*)</th>
            <th className="p-2.5 text-left w-56">Tên phụ kiện (*)</th>
            <th className="p-2.5 text-left w-40">Hãng phụ kiện (*)</th>
            <th className="p-2.5 text-left w-44">Danh mục</th>
            <th className="p-2.5 text-left w-32">Đơn vị (*)</th>
            <th className="p-2.5 text-left w-32">Màu sắc</th>
            <th className="p-2.5 text-left w-44">Quy cách</th>
            <th className="p-2.5 text-right w-36">Giá nhập (đ) (*)</th>
            <th className="p-2.5 text-center w-12">Xóa</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <AccessoryExcelRow
              key={row.rowIndex}
              row={row}
              brands={brands}
              categories={categories}
              isUploading={uploadingRowIndices?.has(row.rowIndex) ?? false}
              onUpdateCell={onUpdateCell}
              onUploadRowImage={onUploadRowImage}
              onRemoveRow={onRemoveRow}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
