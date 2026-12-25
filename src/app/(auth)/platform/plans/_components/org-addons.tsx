'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button, DrawerBody, DrawerHeader, DrawerSection, SideDrawer } from '@/components-remake';
import { getOrgSubscriptionAddons, getPricingAddons, getPricingModules } from '@/actions';
import { moduleShortName } from '@/utils';
import { priceText } from './plan-data';

export const orgAddonsKey = (orgId: number) => ['pricing', 'org-addons', orgId];

// Mục mua thêm của một doanh nghiệp: thẻ một cột (chỉnh số lượng, bỏ), nút Thêm mở drawer con để chọn mục chưa mua
export function OrgAddons({
  orgId,
  edits,
  onEdits,
}: {
  orgId: number;
  edits: Record<number, number>;
  onEdits: (next: Record<number, number>) => void;
}) {
  const addons = useQuery({ queryKey: ['pricing', 'addons'], queryFn: getPricingAddons });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  const current = useQuery({ queryKey: orgAddonsKey(orgId), queryFn: () => getOrgSubscriptionAddons(orgId) });
  const [picking, setPicking] = useState(false);

  const saved = (id: number) => current.data?.find((c) => c.addonId === id)?.quantity ?? 0;
  const qty = (id: number) => edits[id] ?? saved(id);
  const setQty = (id: number, n: number) => onEdits({ ...edits, [id]: Math.min(1000, Math.max(0, n)) });
  // Mục đã ngừng bán nhưng org còn đang dùng thì vẫn hiện để chỉnh hoặc bỏ
  const all = (addons.data ?? []).filter((a) => a.active || saved(a.id) > 0);
  const bought = all.filter((a) => qty(a.id) > 0);
  const available = all.filter((a) => a.active && qty(a.id) === 0);
  const moduleName = (key: string) => moduleShortName(key, modules.data?.find((m) => m.key === key)?.name);
  const monthly = bought.reduce((s, a) => s + a.priceMonth * qty(a.id), 0);

  if (addons.isLoading || current.isLoading)
    return (
      <DrawerSection title="Mua thêm">
        <p className="text-sm text-slate-500">Đang tải…</p>
      </DrawerSection>
    );
  if (addons.isError || current.isError)
    return (
      <DrawerSection title="Mua thêm">
        <p className="text-sm text-red-700">Không tải được phần mua thêm.</p>
      </DrawerSection>
    );
  if (all.length === 0) return null;

  return (
    <DrawerSection title="Mua thêm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{bought.length > 0 ? `${bought.length} mục đang mua` : 'Chưa mua thêm gì'}</p>
        {available.length > 0 && (
          <Button variant="outline" icon={<Plus size={16} aria-hidden="true" />} iconOnly="mobile" onClick={() => setPicking(true)}>
            Thêm
          </Button>
        )}
      </div>
      {bought.length > 0 && (
        <ul className="flex flex-col gap-2">
          {bought.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-block border border-slate-200 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {a.unitLabel}
                  {!a.active && ' (ngừng bán)'}
                </p>
                <p className="text-xs text-slate-500">
                  {moduleName(a.moduleKey)} · {priceText(a.priceMonth)}/tháng
                </p>
              </div>
              <div className="flex flex-none items-center gap-1">
                <button
                  type="button"
                  aria-label="Giảm"
                  onClick={() => setQty(a.id, qty(a.id) - 1)}
                  className="flex size-11 items-center justify-center rounded-control text-slate-600 active:bg-slate-100 md:size-9"
                >
                  {qty(a.id) === 1 ? <Trash2 size={16} aria-hidden="true" /> : <Minus size={16} aria-hidden="true" />}
                </button>
                <span className="w-8 text-center text-sm font-medium tabular-nums">{qty(a.id)}</span>
                <button
                  type="button"
                  aria-label="Tăng"
                  onClick={() => setQty(a.id, qty(a.id) + 1)}
                  className="flex size-11 items-center justify-center rounded-control text-slate-600 active:bg-slate-100 md:size-9"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Tổng mua thêm: <span className="font-medium tabular-nums text-slate-900">{priceText(monthly)}</span> / tháng
        </p>
      </div>

      <SideDrawer isOpen={picking} onClose={() => setPicking(false)} label="Chọn mục mua thêm">
        <DrawerHeader compact title="Chọn mục mua thêm" onClose={() => setPicking(false)} />
        <DrawerBody>
          <ul className="flex w-full flex-col gap-2 py-4 md:w-96">
            {available.length === 0 && <li className="text-sm text-slate-500">Đã chọn hết các mục mua thêm đang bán.</li>}
            {available.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-block border border-slate-200 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{a.unitLabel}</p>
                  <p className="text-xs text-slate-500">
                    {moduleName(a.moduleKey)} · {priceText(a.priceMonth)}/tháng
                  </p>
                  {a.description && <p className="mt-1 text-xs text-slate-500">{a.description}</p>}
                </div>
                <Button variant="outline" onClick={() => setQty(a.id, 1)}>
                  Chọn
                </Button>
              </li>
            ))}
          </ul>
        </DrawerBody>
      </SideDrawer>
    </DrawerSection>
  );
}
