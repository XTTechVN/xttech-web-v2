'use client';

import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { SearchField, Tag } from '@/components-remake';
import type { LibraryCandidate } from '@/components/warehouse/utils/library-candidates';
import { cn, includesSearchText } from '@/utils';
import { num } from '../format';

interface Props {
  label: string;
  candidates: LibraryCandidate[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  existingCodes?: Set<string>;
  loading?: boolean;
  emptyText?: string;
  error?: string;
}

// Danh sách chọn nhiều từ thư viện dùng chung cho Nhôm thanh & Phụ kiện
export function LibraryItemPicker({
  label,
  candidates,
  selectedIds,
  onChange,
  existingCodes,
  loading,
  emptyText = 'Không tìm thấy mặt hàng phù hợp',
  error,
}: Props) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const kw = search.trim();
    if (!kw) return candidates;
    return candidates.filter((c) => includesSearchText(c.name, kw) || includesSearchText(c.code, kw));
  }, [candidates, search]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredPicked = filtered.length > 0 && filtered.every((c) => selectedSet.has(c.id));

  const toggle = (id: number) => {
    onChange(selectedSet.has(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  };

  const toggleAllFiltered = () => {
    const filteredIds = filtered.map((c) => c.id);
    if (allFilteredPicked) {
      const removeSet = new Set(filteredIds);
      onChange(selectedIds.filter((id) => !removeSet.has(id)));
    } else {
      onChange([...new Set([...selectedIds, ...filteredIds])]);
    }
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 flex w-full items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>
          {label} ({selectedIds.length})
        </span>
        {filtered.length > 0 && (
          <button
            type="button"
            onClick={toggleAllFiltered}
            className="min-h-11 cursor-pointer px-1 text-sm font-medium text-primary md:min-h-9"
          >
            {allFilteredPicked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        )}
      </legend>

      <SearchField value={search} onChange={setSearch} label={`Tìm ${label.toLowerCase()}`} placeholder="Tìm theo mã hoặc tên" />

      <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-block border border-slate-200/80 bg-white">
        {loading && <li className="px-3 py-6 text-center text-sm text-slate-500">Đang tải thư viện...</li>}
        {!loading &&
          filtered.map((c) => {
            const checked = selectedSet.has(c.id);
            const exists = existingCodes?.has(c.code);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggle(c.id)}
                  className={cn(
                    'flex min-h-14 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left active:bg-slate-50',
                    checked && 'bg-primary/5',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-5 flex-none items-center justify-center rounded border text-white transition-colors',
                      checked ? 'border-primary bg-primary' : 'border-slate-300 bg-white',
                    )}
                  >
                    {checked && <Check size={14} strokeWidth={2.5} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-slate-900">{c.name}</span>
                      {exists && <Tag tone="amber">Đã có trong kho</Tag>}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-600">{c.code}</span>
                      <span>· {c.hint}</span>
                      <span className="tabular-nums font-medium text-slate-700">· {num(c.costPrice)} đ</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        {!loading && filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-500">{emptyText}</li>}
      </ul>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </fieldset>
  );
}
