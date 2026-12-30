'use client';

import { useQuery } from '@tanstack/react-query';
import { Tag } from '@/components-remake';
import { getOrgSubscription, getPricingModules } from '@/actions';
import { moduleShortName } from '@/utils';
import { LimitList, usedOf } from '@/components/subscription/limit-list';
import { ListState } from '../../../_components/states';

// Khối Mức sử dụng ở trang tổng quan: hạn mức thực dùng (gói + mua thêm) so với mức đang dùng, chỗ căng nhất đứng đầu
export function LimitBlock({ orgId, omit = [] }: { orgId: number; omit?: string[] }) {
  const sub = useQuery({ queryKey: ['pricing', 'org-subscription', orgId], queryFn: () => getOrgSubscription(orgId), retry: false });
  const modules = useQuery({ queryKey: ['pricing', 'modules'], queryFn: getPricingModules });
  // Lỗi gói đã có dải phía trên báo và cho thử lại
  if (sub.isError) return null;
  if (modules.isError) return <ListState kind="error" onRetry={() => modules.refetch()} />;
  const s = sub.data;

  const ratio = (key: string) => {
    const cap = s?.limits?.find((l) => l.limitKey === key)?.limitValue;
    const used = s?.usage ? usedOf(key, s.usage) : null;
    if (cap == null || used === null) return -1;
    return cap === 0 ? Number(used > 0) : used / cap;
  };
  // Chỉ hiện phân hệ có trần số (vẽ được thanh tiến độ)
  const capped = (modules.data ?? [])
    .filter((m) => !omit.includes(m.key) && s?.limits?.some((l) => l.limitKey === m.key && l.limitValue !== null))
    .sort((a, b) => ratio(b.key) - ratio(a.key));
  const over = capped.filter((m) => ratio(m.key) > 1).length;

  return (
    <section aria-labelledby="org-limits" className="min-w-0 overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex min-h-11 items-center justify-between gap-3 px-4 py-2">
        <h2 id="org-limits" className="text-sm font-semibold text-slate-900">
          Mức sử dụng
        </h2>
        {over > 0 && <Tag tone="red">{`${over} mục vượt hạn mức`}</Tag>}
      </div>
      {!s || !modules.data ? (
        <div className="h-32 animate-pulse border-t border-slate-100 bg-slate-50" aria-busy="true" />
      ) : capped.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-6 text-center text-sm text-slate-500">Gói này không giới hạn mức dùng.</p>
      ) : (
        <LimitList items={capped.map((m) => ({ key: m.key, name: moduleShortName(m.key, m.name) }))} limits={s.limits} usage={s.usage} />
      )}
    </section>
  );
}
