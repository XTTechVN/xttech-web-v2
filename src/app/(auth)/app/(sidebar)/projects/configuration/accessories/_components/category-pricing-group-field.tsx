'use client';

import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { updateAccessoryCategory } from '@/actions';
import { COPY_ON_SAVE_TOAST } from '@/components/catalog';
import { Select, Tag } from '@/components-remake';
import { PRICING_GROUP_OPTIONS, PRICING_GROUP_UNDECLARED_LABEL, formatPricingGroup } from '@/config';
import { useCatalogReadOnly } from '@/hooks';
import type { AccessoryCategory, PricingGroup } from '@/types';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';

/** Cách tính của nhóm ảnh hưởng cả phụ kiện (resolvedPricingGroup) và kết quả bóc tách cửa */
export const refreshPricingGroupQueries = () => {
  ['accessory-categories', 'accessories', 'accessories-list', 'all-accessories-dropdown', 'door-bom'].forEach((key) =>
    queryClient.invalidateQueries({ queryKey: [key] }),
  );
};

interface Props {
  category: AccessoryCategory;
  canUpdate: boolean;
}

// Ô chọn cách tính tiền ngay trên dòng nhóm phụ kiện, chọn xong lưu luôn
export function CategoryPricingGroupField({ category, canUpdate }: Props) {
  const { isPlatformAdmin } = useCatalogReadOnly();
  const { mutate, isPending } = useMutation({
    mutationFn: (pricingGroup: PricingGroup | null) => updateAccessoryCategory(category.id, { pricingGroup }),
    onSuccess: () => {
      refreshPricingGroupQueries();
      toast.success(category.isSystem && !isPlatformAdmin ? COPY_ON_SAVE_TOAST : 'Đã lưu cách tính tiền');
    },
    onError: (err) => showErrorToast(err, 'Không thể lưu cách tính tiền'),
  });

  if (!canUpdate) return <Tag>{formatPricingGroup(category.pricingGroup)}</Tag>;

  return (
    <div className="w-full flex-none sm:w-48">
      <Select
        side
        label={`Cách tính tiền của nhóm ${category.name}`}
        labelClassName="sr-only"
        value={category.pricingGroup ?? ''}
        options={PRICING_GROUP_OPTIONS}
        onChange={(v) => {
          const next = (v || null) as PricingGroup | null;
          if (next !== category.pricingGroup) mutate(next);
        }}
        placeholder={PRICING_GROUP_UNDECLARED_LABEL}
        clearLabel={PRICING_GROUP_UNDECLARED_LABEL}
        disabled={isPending}
      />
    </div>
  );
}
