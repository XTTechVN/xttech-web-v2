'use client';

import { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { CatalogOriginTags, RestoreToDefault, isItemCustomized } from '@/components/catalog';
import { Drawer, DrawerBody, DrawerHeader, SearchField, SectionAdd, Tag } from '@/components-remake';
import type { AccessoryCategory } from '@/types';
import { includesSearchText } from '@/utils';
import { CategoryPricingGroupField } from './category-pricing-group-field';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  categories: AccessoryCategory[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onAdd: () => void;
  onEdit: (c: AccessoryCategory) => void;
  onDelete: (c: AccessoryCategory) => void;
}

const ROW_BTN = 'flex size-11 flex-none cursor-pointer items-center justify-center rounded-control text-slate-500 active:bg-slate-100 md:size-9 md:hover:bg-slate-100';

// Quản lý danh mục phụ kiện: danh sách theo thứ tự hiển thị; thêm/sửa mở drawer con
export function AccessoryCategoryManagerDrawer({ isOpen, onClose, categories, canCreate, canUpdate, canDelete, onAdd, onEdit, onDelete }: Props) {
  const [search, setSearch] = useState('');
  const kw = search.trim();
  const undeclared = categories.filter((c) => !c.pricingGroup).length;
  const rows = useMemo(
    () =>
      [...categories]
        .filter((c) => !kw || includesSearchText(c.name, kw) || includesSearchText(c.code, kw) || includesSearchText(c.description, kw))
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [categories, kw],
  );
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Quản lý danh mục phụ kiện" width={640}>
      <DrawerHeader compact title="Danh mục phụ kiện" onClose={onClose} />
      <DrawerBody>
        <div className="py-3">
          <div className="mb-3 flex">
            <SearchField value={search} onChange={setSearch} label="Tìm danh mục" placeholder="Tìm theo mã, tên hoặc mô tả..." />
          </div>
          <p className="mb-3 rounded-control border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Đổi cách tính tiền có thể làm giá bán thay đổi khi cửa được tính lại.
          </p>
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              {rows.length} danh mục
              {undeclared > 0 && <Tag tone="amber">{`${undeclared} nhóm chưa khai`}</Tag>}
            </p>
            {canCreate && <SectionAdd label="Thêm danh mục" onClick={onAdd} />}
          </div>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">{kw ? 'Không có danh mục khớp từ khóa.' : 'Chưa có danh mục nào.'}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate text-sm font-semibold text-slate-900" title={c.name}>
                      {c.name}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Tag tone="blue">{c.code}</Tag>
                      <CatalogOriginTags item={c} />
                      {c.isActive === false && <Tag>Khóa</Tag>}
                    </p>
                    {c.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</p>}
                  </div>
                  <CategoryPricingGroupField category={c} canUpdate={canUpdate} />
                  {canUpdate && (
                    <RestoreToDefault
                      kind="accessory-category"
                      id={c.id}
                      name={c.name}
                      isCustomized={isItemCustomized(c)}
                    />
                  )}
                  {canUpdate && (
                    <button type="button" aria-label={`Sửa danh mục ${c.name}`} className={ROW_BTN} onClick={() => onEdit(c)}>
                      <Pencil size={16} />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" aria-label={`Xóa danh mục ${c.name}`} className={`${ROW_BTN} md:hover:text-red-600`} onClick={() => onDelete(c)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DrawerBody>
    </Drawer>
  );
}
