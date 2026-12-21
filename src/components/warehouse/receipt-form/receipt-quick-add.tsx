'use client';

import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getBrands, getReceiptCatalog } from '@/actions';
import { AccessoryFormDrawer } from '@/components/accessory-form';
import { ProfileBarFormDrawer } from '@/components/profile-bar-form';
import type { WarehouseItem } from '@/types';
import { buildReceiptLibrary, type ReceiptLibrary } from './library-rows';
import type { FormRow } from './receipt-rows';
import { RECEIPT_CATALOG_KEY } from './use-receipt-catalog';

export type QuickAddKind = 'profile' | 'accessory';
export interface QuickAddTarget {
  rowId: string;
  kind: QuickAddKind;
}

interface Props {
  /** Dòng đang chờ điền và loại cần thêm; null = đóng */
  target: QuickAddTarget | null;
  items: WarehouseItem[];
  onClose: () => void;
  /** Thư viện đã làm mới và phần dữ liệu để điền vào dòng, giống khi chọn từ thư viện */
  onFilled: (rowId: string, library: ReceiptLibrary, patch: Partial<FormRow>) => void;
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' });

// Thêm nhanh thanh profile / phụ kiện ngay trên phiếu nhập: mở drawer của danh mục, lưu xong thì tải lại thư viện
// và điền mục vừa tạo vào đúng dòng. Phải đặt NGOÀI <form> của phiếu (sự kiện gửi của form con nổi bọt qua portal lên form phiếu).
export function ReceiptQuickAdd({ target, items, onClose, onFilled }: Props) {
  const queryClient = useQueryClient();
  const kind = target?.kind;
  const { data: profileBrands } = useQuery({
    queryKey: ['brands', 'aluminum'],
    queryFn: async () => (await getBrands({ offset: 0, limit: 9999, brandType: 'aluminum' })).items,
    enabled: kind === 'profile',
  });
  const { data: accessoryBrands } = useQuery({
    queryKey: ['brands', 'accessory'],
    queryFn: async () => {
      const res = await getBrands({ limit: 9999, offset: 0, allowDeleted: false, brandType: 'accessory' });
      if (res.items?.length) return res.items;
      return (await getBrands({ limit: 9999, offset: 0, allowDeleted: false })).items || [];
    },
    enabled: kind === 'accessory',
  });
  const profileList = useMemo(() => [...(profileBrands ?? [])].sort(byName), [profileBrands]);
  const accessoryList = useMemo(() => [...(accessoryBrands ?? [])].sort(byName), [accessoryBrands]);

  const fill = async (picked: QuickAddKind, id: number) => {
    if (!target) return;
    try {
      // Thư viện của phiếu có thể chưa kịp có mục mới: tải lại ngay rồi mới chọn
      const fresh = await queryClient.fetchQuery({ queryKey: RECEIPT_CATALOG_KEY, queryFn: getReceiptCatalog, staleTime: 0 });
      queryClient.setQueryData(RECEIPT_CATALOG_KEY, fresh);
      const library = buildReceiptLibrary(fresh, items);
      const patch = library.pick(`${picked}:${id}`);
      if (patch) onFilled(target.rowId, library, patch);
      else toast('Đã thêm vào danh mục. Hãy chọn lại ở ô vật tư của dòng.');
    } catch {
      toast('Đã thêm vào danh mục. Hãy chọn lại ở ô vật tư của dòng.');
    }
  };

  return (
    <>
      <ProfileBarFormDrawer
        isOpen={kind === 'profile'}
        onClose={onClose}
        profileBar={null}
        isCopy={false}
        brands={profileList}
        defaultBrandId={profileList[0]?.id ?? null}
        onCreated={(bar) => void fill('profile', bar.id)}
      />
      <AccessoryFormDrawer
        isOpen={kind === 'accessory'}
        onClose={onClose}
        accessory={null}
        brands={accessoryList}
        defaultBrandId={accessoryList[0]?.id ?? null}
        onCreated={(acc) => void fill('accessory', acc.id)}
      />
    </>
  );
}
