'use client';

import { useQuery } from '@tanstack/react-query';
import { Button, Chip, DrawerSection } from '@/components-remake';
import { getPricingModules, getRetailPrices } from '@/actions';
import type { PricingCycle } from '@/types';
import { retailGroups } from '@/utils';
import { CYCLES, priceText, retailTotal } from './plan-data';

/** Chọn phân hệ mua lẻ theo hạng và chu kỳ. Phân hệ tặng kèm (giá trống) không cần chọn, đã gộp vào tên mục mua kèm. */
export function RetailModules({
  tier,
  cycle,
  value,
  onChange,
}: {
  tier: string;
  cycle: PricingCycle;
  value: string[];
  onChange: (keys: string[]) => void;
}) {
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const prices = useQuery({ queryKey: ['pricing', 'retail-prices'], queryFn: getRetailPrices });

  if (modules.isLoading || prices.isLoading) return <div className="h-32 animate-pulse rounded-block bg-slate-50" aria-busy="true" />;
  if (modules.isError || prices.isError)
    return (
      <div className="flex items-center justify-between gap-2 text-sm text-red-700">
        Không tải được bảng giá lẻ.
        <Button variant="outline" onClick={() => void Promise.all([modules.refetch(), prices.refetch()])}>
          Thử lại
        </Button>
      </div>
    );

  const all = modules.data ?? [];
  const priceFor = (key: string) => prices.data?.find((p) => p.moduleKey === key && p.tier === tier && p.cycle === cycle)?.price ?? null;
  const requiresOf = (key: string) => all.find((m) => m.key === key)?.requiresModuleKey;
  // Chọn phân hệ phụ thuộc thì chọn luôn phân hệ gốc; bỏ phân hệ gốc thì bỏ luôn phần phụ thuộc
  const toggle = (key: string) => {
    if (value.includes(key)) return onChange(value.filter((k) => k !== key && requiresOf(k) !== key));
    const need = requiresOf(key);
    onChange([...new Set([...value, ...(need ? [need] : []), key])]);
  };

  return (
    <DrawerSection title="Phân hệ mua lẻ">
      <div className="flex flex-col gap-2">
        {retailGroups(all, prices.data ?? []).sold.map((m) => (
            <Chip key={m.key} selected={value.includes(m.key)} className="flex w-full items-center justify-between gap-3 text-left" onClick={() => toggle(m.key)}>
              <span className="min-w-0">{m.name}</span>
              <span className="flex-none tabular-nums">{priceText(priceFor(m.key))}</span>
            </Chip>
        ))}
      </div>
      <p className="text-sm text-slate-600">
        Tổng giá lẻ {CYCLES.find((c) => c.value === cycle)?.label.toLowerCase()}:{' '}
        <span className="font-medium tabular-nums text-slate-900">{retailTotal(prices.data ?? [], value, tier, cycle).toLocaleString('vi-VN')} đ</span>. Phân hệ không
        chọn giữ hạn mức gói Cu.
      </p>
    </DrawerSection>
  );
}
