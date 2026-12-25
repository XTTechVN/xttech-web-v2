// Số liệu tính từ danh sách doanh nghiệp (GET /platform/organizations)
import type { PlatformOrganization } from '@/types';
import { FREE_PLAN_CODE, type OrgTab } from '../_constants/platform.constants';

const DAY = 86_400_000;

export const matchTab = (o: PlatformOrganization, tab: OrgTab) =>
  tab === 'all' ||
  (tab === 'paid' && o.subscriptionStatus === 'active' && o.planCode !== FREE_PLAN_CODE) ||
  (tab === 'trial' && o.subscriptionStatus === 'trial') ||
  (tab === 'suspended' && o.status !== 'active');

export function orgStats(all: PlatformOrganization[], now: number, months = 6) {
  // Org "system" là của nhà vận hành, không tính là khách hàng
  const orgs = all.filter((o) => o.kind !== 'system');
  const expiresIn = (o: PlatformOrganization) => (o.planExpiresAt ? new Date(o.planExpiresAt).getTime() - now : null);
  const within = (o: PlatformOrganization, days: number) => {
    const left = expiresIn(o);
    return left !== null && left >= 0 && left <= days * DAY;
  };
  const today = new Date(now);
  const byMonth = Array.from({ length: months }, (_, i) => {
    const m = new Date(today.getFullYear(), today.getMonth() - (months - 1 - i), 1);
    const count = orgs.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
    }).length;
    return { label: `T${m.getMonth() + 1}`, count };
  });
  const plans = new Map<string, number>();
  for (const o of orgs) if (o.planName) plans.set(o.planName, (plans.get(o.planName) ?? 0) + 1);
  const paid = orgs.filter((o) => matchTab(o, 'paid')).length;

  return {
    total: orgs.length,
    users: orgs.reduce((n, o) => n + o.userCount, 0),
    paid,
    trial: orgs.filter((o) => matchTab(o, 'trial')).length,
    noPlan: orgs.filter((o) => !o.planName).length,
    free: orgs.filter((o) => o.planCode === FREE_PLAN_CODE).length,
    paidPercent: orgs.length ? Math.round((paid / orgs.length) * 100) : 0,
    newThisMonth: byMonth[byMonth.length - 1]?.count ?? 0,
    trialEnding: orgs.filter((o) => o.subscriptionStatus === 'trial' && within(o, 7)),
    expiring: orgs.filter((o) => within(o, 30)),
    expired: orgs.filter((o) => (expiresIn(o) ?? 0) < 0),
    suspended: orgs.filter((o) => o.status !== 'active'),
    byMonth,
    plans: [...plans.entries()].sort((a, b) => b[1] - a[1]),
  };
}
