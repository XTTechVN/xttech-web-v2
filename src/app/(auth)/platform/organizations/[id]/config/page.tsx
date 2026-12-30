'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPlatformOrganizations } from '@/actions';
import { ListState } from '../../../_components/states';
import { AssistantBlock } from '../_components/assistant-block';
import { DeleteOrgButton } from '../_components/delete-org-button';
import { PlanBlock } from '../_components/plan-block';
import { SettingRow } from '../_components/setting-row';

export default function PlatformOrganizationConfigPage({ params }: { params: Promise<{ id: string }> }) {
  const orgId = Number(use(params).id);
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const org = orgs.data?.find((o) => o.id === orgId);
  if (!org) return null;
  if (org.kind !== 'standard') return <ListState kind="empty" emptyText="Doanh nghiệp quản trị nền tảng không có phần cấu hình." />;

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <PlanBlock orgId={orgId} />
      <AssistantBlock orgId={orgId} />
      <section aria-label="Xóa doanh nghiệp" className="rounded-block border border-red-200 bg-white">
        <SettingRow label="Vùng nguy hiểm" value="Xóa vĩnh viễn dữ liệu và tệp" action={<DeleteOrgButton key={org.id} org={org} />} />
      </section>
    </div>
  );
}
