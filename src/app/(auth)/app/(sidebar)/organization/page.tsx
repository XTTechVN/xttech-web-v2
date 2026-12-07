'use client';

import { AccessDenied } from '@/components/access-denied';
import { PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import { OrganizationProfileView } from './_components/organization-profile-view';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('org_profile:read')) return <AccessDenied />;
  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading
        title="Thông tin doanh nghiệp"
        description="Thông tin bên bán in trên báo giá, hợp đồng và phiếu sản xuất."
      />
      <OrganizationProfileView canUpdate={can('org_profile:update')} />
    </div>
  );
};

export default Page;
