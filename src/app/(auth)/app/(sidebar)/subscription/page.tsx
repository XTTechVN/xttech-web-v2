'use client';

import { useQuery } from '@tanstack/react-query';
import { PageHeading, Tag } from '@/components-remake';
import { AccessDenied } from '@/components/access-denied';
import { LimitList } from '@/components/subscription/limit-list';
import { getOrganizationSubscription } from '@/actions';
import { useCan, useIsIosApp } from '@/hooks';
import { moduleShortName } from '@/utils';
import { getErrorMessage } from '@/utils/error';
import type { MySubscription, PricingCycle } from '@/types';

const CYCLE: Record<PricingCycle, string> = { m: 'Theo tháng', y1: '1 năm', y2: '2 năm', y3: '3 năm' };
const date = (iso: string) => new Date(iso).toLocaleDateString('vi-VN');
const money = (n: number) => `${n.toLocaleString('vi-VN')} đ`;

function Block({ id, title, aside, children }: { id: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 id={id} className="text-sm font-semibold text-slate-900">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Summary({ data }: { data: MySubscription }) {
  const s = data.subscription;
  const expiry = s.expiresAt ? `${date(s.expiresAt)}${s.daysLeft !== null ? ` · còn ${s.daysLeft} ngày` : ''}` : 'Không hết hạn';
  const rows: [string, string][] = [
    ['Chu kỳ', s.cycle ? CYCLE[s.cycle] : '—'],
    ['Ngày đăng ký', date(s.startedAt)],
    ['Hết hạn', expiry],
  ];
  if (s.moduleKeys.length) rows.unshift(['Phân hệ mua lẻ', s.moduleKeys.map((k) => moduleShortName(k)).join(', ')]);
  return (
    <Block
      id="sub-plan"
      title="Gói đang dùng"
      aside={
        <span className="flex items-center gap-2">
          <Tag tone="blue">{s.planName}</Tag>
          {s.status === 'trial' && <Tag tone="amber">Dùng thử</Tag>}
        </span>
      }
    >
      <dl className="divide-y divide-slate-100 border-t border-slate-100">
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2 text-sm">
            <dt className="flex-none text-slate-500">{k}</dt>
            <dd className={`min-w-0 text-right tabular-nums ${k === 'Hết hạn' && s.expiringSoon ? 'font-medium text-amber-700' : 'text-slate-900'}`}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </Block>
  );
}

function Addons({ data }: { data: MySubscription }) {
  const total = data.addons.reduce((sum, a) => sum + a.priceMonth * a.quantity, 0);
  return (
    <Block
      id="sub-addons"
      title="Mua thêm"
      aside={data.addons.length > 0 && <span className="text-xs tabular-nums text-slate-500">{money(total)} / tháng</span>}
    >
      {data.addons.length === 0 ? (
        <p className="border-t border-slate-100 px-4 py-6 text-center text-sm text-slate-500">Chưa mua thêm gì.</p>
      ) : (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {data.addons.map((a) => (
            <li key={a.addonId} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
              <span className="min-w-0 truncate text-slate-900">
                {a.unitLabel}
                <span className="text-slate-500"> × {a.quantity}</span>
              </span>
              <span className="flex-none text-right tabular-nums text-slate-600">
                +{(a.unitQuantity * a.quantity).toLocaleString('vi-VN')} {moduleShortName(a.moduleKey).toLowerCase()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

const Page = () => {
  const { can, isReady } = useCan();
  const isIos = useIsIosApp();
  const allowed = isReady && can('subscription:read');
  const q = useQuery({ queryKey: ['organization-subscription'], queryFn: getOrganizationSubscription, enabled: allowed, retry: false });
  if (!isReady) return null;
  if (!allowed) return <AccessDenied />;
  const data = q.data;

  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Gói dịch vụ" description={`Gói đăng ký của doanh nghiệp${isIos ? ' và hạn mức còn lại' : ', hạn mức còn lại và phần đã mua thêm'}.`} />
      {q.isError && (
        <p role="alert" className="rounded-block border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {getErrorMessage(q.error, 'Không tải được gói dịch vụ.')}
        </p>
      )}
      {q.isLoading && <div className="h-48 animate-pulse rounded-block bg-slate-50" aria-busy="true" />}
      {data && (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex flex-col gap-3 md:gap-4">
            {data.downgraded && (
              <p role="status" className="rounded-block border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Gói {data.downgraded.fromPlan} đã hết hạn ngày {date(data.downgraded.at)}, doanh nghiệp đang dùng gói miễn phí.
              </p>
            )}
            <Summary data={data} />
            {!isIos && <Addons data={data} />}
          </div>
          <Block id="sub-limits" title="Hạn mức">
            <LimitList
              items={data.limits.map((l) => ({ key: l.limitKey, name: moduleShortName(l.limitKey) }))}
              limits={data.limits}
              usage={data.subscription.usage}
            />
          </Block>
        </div>
      )}
    </div>
  );
};

export default Page;
