'use client';

import { Suspense } from 'react';
import { AccessDenied } from '@/components/access-denied';
import { PageHeading } from '@/components-remake';
import { useCan } from '@/hooks';
import SuggestionTable from './_components/list/table';

const Page = () => {
  const { can, isReady } = useCan();
  if (!isReady) return null;
  if (!can('suggestion:read')) return <AccessDenied />;
  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Đề xuất" description="Gửi và xem xét đề xuất, sáng kiến." />
      {/* useSearchParams (liên kết ?id=) cần Suspense */}
      <Suspense fallback={null}>
        <SuggestionTable />
      </Suspense>
    </div>
  );
};

export default Page;
