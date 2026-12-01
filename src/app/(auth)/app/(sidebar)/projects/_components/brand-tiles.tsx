'use client';

import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Check, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateBrand } from '@/actions';
import { SearchField } from '@/components-remake';
import { useCan, useCatalogReadOnly } from '@/hooks';
import { isBrandFavorite, otherFavoritesOf, type Brand } from '@/types';
import { includesSearchText, showErrorToast } from '@/utils';
import { cn } from '@/utils/cn';
import queryClient from '@/utils/query';
import { BrandLogo } from '../configuration/brand/_components/brand-logo';

interface Props {
  brands: Brand[];
  value: number | null;
  onChange: (id: number) => void;
}

// Chọn hãng ngay trong bộ lọc: ô tìm hãng, ô logo lớn, tên nhỏ bên dưới; sao ở góc để đặt hãng mặc định
export function BrandTiles({ brands, value, onChange }: Props) {
  const { can } = useCan();
  const { isPlatformAdmin } = useCatalogReadOnly();
  const [keyword, setKeyword] = useState('');
  const shown = useMemo(() => {
    const q = keyword.trim();
    return q ? brands.filter((b) => includesSearchText(b.name, q) || includesSearchText(b.code || '', q)) : brands;
  }, [brands, keyword]);

  // Mỗi nhóm chỉ một hãng mặc định: đặt hãng mới thì bỏ cờ hãng cũ cùng nhóm
  const toggle = useMutation({
    mutationFn: async (brand: Brand) => {
      if (isBrandFavorite(brand, isPlatformAdmin)) return updateBrand(brand.id, { sortOrder: 0 });
      await Promise.all(otherFavoritesOf(brands, brand, isPlatformAdmin).map((b) => updateBrand(b.id, { sortOrder: 0 })));
      return updateBrand(brand.id, { sortOrder: 1 });
    },
    onSuccess: (saved, brand) => {
      ['brands', 'brands-picker', 'brands-list'].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      if (saved.id !== brand.id && value === brand.id) onChange(saved.id);
      toast.success(isBrandFavorite(brand, isPlatformAdmin) ? 'Đã bỏ hãng mặc định' : `Đã đặt "${brand.name}" làm hãng mặc định khi vào trang`);
    },
    onError: (e) => showErrorToast(e, 'Không thể cập nhật hãng mặc định'),
  });

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-slate-500" id="brand-tiles-label">
        Hãng
      </span>
      <SearchField value={keyword} onChange={setKeyword} label="Tìm hãng" placeholder="Tìm hãng..." />
      {shown.length === 0 && <p className="py-3 text-center text-xs text-slate-500">Không tìm thấy hãng.</p>}
      <ul role="radiogroup" aria-labelledby="brand-tiles-label" className="grid grid-cols-[repeat(4,minmax(0,1fr))] gap-2">
        {shown.map((b) => {
          const on = b.id === value;
          const fav = isBrandFavorite(b, isPlatformAdmin);
          return (
            <li key={b.id} className="relative min-w-0">
              <button
                type="button"
                role="radio"
                aria-checked={on}
                title={b.name}
                onClick={() => onChange(b.id)}
                className="flex w-full min-w-0 cursor-pointer flex-col items-center gap-1 rounded-control p-1 transition active:scale-95"
              >
                <span className="relative w-full">
                  <BrandLogo brand={b} className={cn('aspect-square w-full', on ? 'border-primary ring-2 ring-primary/30' : 'md:hover:border-slate-400')} />
                  {on && (
                    <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-white">
                      <Check size={10} />
                    </span>
                  )}
                </span>
                <span className={cn('w-full truncate text-center text-xs', on ? 'font-medium text-primary' : 'text-slate-600')}>{b.name}</span>
              </button>
              {can('catalog:update') && (
                <button
                  type="button"
                  aria-label={fav ? `Bỏ hãng mặc định ${b.name}` : `Đặt ${b.name} làm hãng mặc định`}
                  aria-pressed={fav}
                  title={fav ? 'Bỏ hãng mặc định' : 'Đặt làm hãng mặc định khi vào trang'}
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate(b)}
                  className="absolute left-1 top-1 flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/80 transition active:scale-90 disabled:cursor-default"
                >
                  <Star size={14} className={fav ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
