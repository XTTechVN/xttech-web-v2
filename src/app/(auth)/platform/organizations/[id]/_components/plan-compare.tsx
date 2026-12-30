'use client';

import { Button, Tag } from '@/components-remake';
import { usedOf } from '@/components/subscription/limit-list';
import type { OrgSubscription, PricingPlan } from '@/types';
import { limitText, priceOf } from '../../../plans/_components/plan-data';

const LIMITS = [
  { key: 'hr', label: 'Nhân sự' },
  { key: 'project', label: 'Dự án' },
  { key: 'task', label: 'Công việc' },
  { key: 'customer', label: 'Khách hàng' },
  { key: 'doc', label: 'Lưu trữ' },
  { key: 'accounting', label: 'Chứng từ kế toán' },
];
const num = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Các gói đặt cạnh nhau: giá, hạn mức, chỗ nào thấp hơn mức đang dùng thì báo đỏ
export function PlanCompare({ sub, plans, onPick }: { sub: OrgSubscription; plans: PricingPlan[]; onPick: (planId: number) => void }) {
  const retail = sub.moduleKeys.length > 0;
  const shown = plans.filter((p) => p.active || p.id === sub.planId);

  return (
    <section aria-labelledby="org-plan-compare" className="flex flex-col gap-2">
      <h2 id="org-plan-compare" className="text-sm font-semibold text-slate-900">
        So sánh các gói
      </h2>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 xl:grid-cols-4">
        {shown.map((p) => {
          const current = p.id === sub.planId;
          const month = priceOf(p, 'm');
          const year = priceOf(p, 'y1');
          return (
            <li key={p.id} className={`flex min-w-0 flex-col rounded-block border bg-white p-4 ${current ? 'border-primary ring-1 ring-primary' : 'border-slate-200/80'}`}>
              <div className="flex min-h-7 items-center justify-between gap-2">
                <h3 className="min-w-0 truncate font-heading text-base font-semibold text-slate-900">{p.name}</h3>
                {current && <Tag tone="blue">{retail ? 'Đang mua lẻ' : 'Đang dùng'}</Tag>}
              </div>
              <p className="mt-2 text-xl font-semibold tabular-nums text-slate-900">
                {month ? `${num(month)} đ` : 'Miễn phí'}
                {month > 0 && <span className="text-xs font-normal text-slate-500"> / tháng</span>}
              </p>
              <p className="min-h-4 text-xs tabular-nums text-slate-500">{year > 0 && `hoặc ${num(year)} đ / năm`}</p>
              <dl className="mt-3 flex flex-col divide-y divide-slate-100 border-t border-slate-100 text-sm">
                {LIMITS.map(({ key, label }) => {
                  const l = p.limits.find((x) => x.limitKey === key);
                  const cap = l?.limitValue ?? null;
                  const used = sub.usage ? usedOf(key, sub.usage) : null;
                  const over = cap !== null && used !== null && used > cap;
                  return (
                    <div key={key} className="flex items-start justify-between gap-2 py-2">
                      <dt className="text-slate-500">{label}</dt>
                      <dd className={`text-right tabular-nums ${over ? 'font-medium text-red-700' : 'text-slate-900'}`}>
                        {cap === null ? 'Không giới hạn' : `${limitText(cap, key === 'doc' ? 'GB' : undefined)}${l?.perMonth ? ' / tháng' : ''}`}
                        {over && <span className="block text-xs">đang dùng {num(used)}</span>}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <div className="mt-auto pt-3">
                <Button variant="outline" className="w-full" onClick={() => onPick(p.id)}>
                  {!current ? 'Chọn gói này' : month ? 'Sửa thời hạn, mua thêm' : 'Mua thêm'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
