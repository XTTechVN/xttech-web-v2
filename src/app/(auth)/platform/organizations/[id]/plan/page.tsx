'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPlatformOrganizations } from '@/actions';
import { ListState } from '../../../_components/states';
import { PlanBlock } from '../_components/plan-block';

export default function PlatformOrganizationPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const orgId = Number(use(params).id);
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const org = orgs.data?.find((o) => o.id === orgId);
  if (!org) return null;
  if (org.kind !== 'standard') return <ListState kind="empty" emptyText="Doanh nghiệp quản trị nền tảng không dùng gói dịch vụ." />;

  return (
    <PlanBlock orgId={orgId} standard />
  );
}
