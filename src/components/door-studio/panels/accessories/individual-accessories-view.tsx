'use client';

import React, { useState, useMemo } from 'react';
import { Accessory, Brand, SelectedAccessoryItem } from '@/types';
import { ACCESSORY_UNIT_CONFIG } from '@/types/accessory';
import { Plus, Minus, Package } from 'lucide-react';

/** Tên hãng của phụ kiện (ưu tiên quan hệ `brand`, dự phòng tra theo `brandId`). */
export function getAccessoryBrandName(a: Accessory, brands: Brand[]): string {
  const direct = a.brand?.name?.trim();
  if (direct) return direct;
  if (a.brandId == null) return '';
  return brands.find((b) => b.id === a.brandId)?.name?.trim() || '';
}

interface IndividualAccessoriesViewProps {
  accessories: Accessory[];
  brands?: Brand[];
  /** Từ khóa tìm kiếm (ô tìm nằm ở thanh đầu tab, dùng chung bố cục với combo) */
  search: string;
  /** Hãng đang lọc, 'all' = tất cả */
  brandFilter: string;
  selectedAccessories: SelectedAccessoryItem[];
  onUpdateAccessoryQty: (accessoryId: number, delta: number) => void;
  onSetAccessoryQty: (accessoryId: number, qty: number) => void;
}

export const IndividualAccessoriesView: React.FC<IndividualAccessoriesViewProps> = ({
  accessories,
  brands = [],
  search,
  brandFilter,
  selectedAccessories,
  onUpdateAccessoryQty,
  onSetAccessoryQty,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const selectedMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of selectedAccessories) {
      map.set(item.accessoryId, item.quantity);
    }
    return map;
  }, [selectedAccessories]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    accessories.forEach((a) => {
      if (a.category?.name) set.add(a.category.name);
    });
    return Array.from(set);
  }, [accessories]);

  const filtered = useMemo(() => {
    return accessories.filter((a) => {
      if (brandFilter !== 'all' && getAccessoryBrandName(a, brands) !== brandFilter) {
        return false;
      }
      if (selectedCategory !== 'all' && a.category?.name !== selectedCategory) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = a.name.toLowerCase().includes(q);
        const matchCode = a.code ? a.code.toLowerCase().includes(q) : false;
        const matchSpec = a.specification ? a.specification.toLowerCase().includes(q) : false;
        if (!matchName && !matchCode && !matchSpec) return false;
      }
      return true;
    });
  }, [accessories, selectedCategory, brandFilter, brands, search]);

  return (
    <div className="flex flex-col gap-3">
      {/* Dòng đếm — cùng vị trí với dòng "bộ combo khả dụng" */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
        <span>
          {filtered.length} phụ kiện khả dụng
          {brandFilter !== 'all' && <span className="text-primary ml-1">· {brandFilter}</span>}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-slate-200 text-slate-900 border border-slate-300 font-bold'
                  : 'bg-white border border-slate-200/70 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              Tất cả
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-primary/10 text-primary border border-primary/30 font-bold shadow-2xs'
                    : 'bg-white border border-slate-200/70 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[500px]">
            <thead className="sticky top-0 bg-slate-50/95 backdrop-blur-xs z-10">
              <tr className="border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
                <th className="py-2.5 px-3.5">Mã & Tên phụ kiện</th>
                <th className="py-2.5 px-3">Phân loại</th>
                <th className="py-2.5 px-2.5 text-center">ĐVT</th>
                <th className="py-2.5 px-3 text-right">Giá nhập</th>
                <th className="py-2.5 px-3 text-center w-28">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {filtered.map((acc) => {
                const qty = selectedMap.get(acc.id) || 0;
                const isSelected = qty > 0;
                const price = acc.costPrice || 0;
                const unitCfg = acc.unit ? ACCESSORY_UNIT_CONFIG[acc.unit] : null;

                return (
                  <tr
                    key={acc.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-blue-50/30 hover:bg-blue-50/50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <td className="py-2.5 px-3.5">
                      <div className="font-semibold text-slate-900">{acc.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {acc.code || '---'} {acc.specification && `| ${acc.specification}`}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500">
                      {acc.category?.name || 'Phụ kiện lẻ'}
                    </td>
                    <td className="py-2.5 px-2.5 text-center">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono border border-slate-200/60">
                        {unitCfg ? unitCfg.label : acc.unit || 'Cái'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {price > 0 ? `${price.toLocaleString('vi-VN')} đ` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {isSelected ? (
                        <div className="inline-flex items-center gap-1 border border-primary/30 rounded-lg p-0.5 bg-primary/5">
                          <button
                            type="button"
                            onClick={() => onUpdateAccessoryQty(acc.id, -1)}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-white text-slate-700 cursor-pointer transition-colors"
                          >
                            <Minus size={11} />
                          </button>
                          <span className="w-6 text-center font-bold font-mono text-xs text-primary">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateAccessoryQty(acc.id, 1)}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-white text-primary cursor-pointer transition-colors"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateAccessoryQty(acc.id, 1)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-primary hover:text-white text-slate-700 font-semibold text-[11px] transition-all cursor-pointer flex items-center gap-1 mx-auto shadow-2xs"
                        >
                          <Plus size={11} />
                          <span>Thêm</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-8 text-center text-gray-400 space-y-1">
            <Package size={24} className="mx-auto text-gray-300" />
            <p className="text-xs">Không tìm thấy phụ kiện nào phù hợp</p>
          </div>
        )}
      </div>
    </div>
  );
};
