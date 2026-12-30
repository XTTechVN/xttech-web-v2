'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPlatformOrganizations } from '@/actions';
import { ListState } from '../../../_components/states';
import { AssistantBlock } from '../_components/assistant-block';
import { AssistantUsage } from '../_components/assistant-usage';

export default function PlatformOrganizationAssistantPage({ params }: { params: Promise<{ id: string }> }) {
  const orgId = Number(use(params).id);
  const orgs = useQuery({ queryKey: ['platform-orgs'], queryFn: getPlatformOrganizations });
  const org = orgs.data?.find((o) => o.id === orgId);
  if (!org) return null;
  if (org.kind !== 'standard') return <ListState kind="empty" emptyText="Doanh nghiệp quản trị nền tảng không dùng trợ lý." />;

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <AssistantBlock orgId={orgId} standard>
        <AssistantUsage orgId={orgId} standard />
      </AssistantBlock>
    </div>
  );
}
